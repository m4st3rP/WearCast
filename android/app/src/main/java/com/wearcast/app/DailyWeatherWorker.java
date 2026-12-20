package com.wearcast.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Periodic Android WorkManager worker that runs every 24h (and survives device reboots)
 * to fetch fresh Open-Meteo weather and deliver an accurate daily outfit notification
 * even when the user has not opened WearCast for weeks.
 */
public class DailyWeatherWorker extends Worker {

    private static final String CHANNEL_ID = "wearcast-daily";
    private static final int DAILY_WORKER_NOTIFICATION_ID = 7001;

    public DailyWeatherWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences(
            WearCastNativePlugin.PREFS_NAME,
            Context.MODE_PRIVATE
        );

        if (!prefs.getBoolean("enabled", false)) {
            return Result.success();
        }

        // Avoid duplicate alerts on days already covered by Capacitor's exact 14-day local alarms
        String coveredUntil = prefs.getString("coveredUntilDate", "");
        java.text.SimpleDateFormat isoDay = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String todayStr = isoDay.format(new java.util.Date());
        if (coveredUntil != null && !coveredUntil.isEmpty() && todayStr.compareTo(coveredUntil) <= 0) {
            return Result.success();
        }

        String latStr = prefs.getString("lat", null);
        String lonStr = prefs.getString("lon", null);
        if (latStr == null || lonStr == null) {
            return Result.success();
        }

        String locationName = prefs.getString("locationName", "Your Location");
        String unitSystem = prefs.getString("unitSystem", "metric");
        boolean isMetric = !"imperial".equals(unitSystem);
        float sensitivityC = prefs.getFloat("sensitivity", 0f);
        String activity = prefs.getString("activityProfile", "casual");

        float shortsC = toCelsius(prefs.getFloat("shortsTemp", 22f), isMetric);
        float sweaterC = toCelsius(prefs.getFloat("sweaterTemp", 19f), isMetric);
        float jacketC = toCelsius(prefs.getFloat("jacketTemp", 14f), isMetric);
        float heavyJacketC = toCelsius(prefs.getFloat("heavyJacketTemp", 4f), isMetric);
        float accessoriesC = toCelsius(prefs.getFloat("accessoriesTemp", 0f), isMetric);
        int umbrellaProb = prefs.getInt("umbrellaProb", 40);

        try {
            String apiUrl =
                "https://api.open-meteo.com/v1/forecast?latitude=" + latStr +
                "&longitude=" + lonStr +
                "&current=temperature_2m,relative_humidity_2m,wind_speed_10m" +
                "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
                "&forecast_days=1&timezone=auto";

            JSONObject json = fetchJson(apiUrl);
            JSONObject current = json.getJSONObject("current");
            JSONObject daily = json.getJSONObject("daily");

            double tempC = current.optDouble("temperature_2m", 15.0);
            double rh = current.optDouble("relative_humidity_2m", 55.0);
            double windKmh = current.optDouble("wind_speed_10m", 10.0);

            JSONArray maxTemps = daily.getJSONArray("temperature_2m_max");
            JSONArray minTemps = daily.getJSONArray("temperature_2m_min");
            JSONArray precipProbs = daily.getJSONArray("precipitation_probability_max");

            double tempMaxC = maxTemps.optDouble(0, tempC);
            double tempMinC = minTemps.optDouble(0, tempC);
            int precipProbMax = (int) Math.round(precipProbs.optDouble(0, 0.0));

            double utciC = estimateUtciC(tempC, rh, windKmh);
            double metabolicShift = "active".equals(activity) ? 5.5 : "commute".equals(activity) ? 2.0 : 0.0;
            double perceivedC = utciC - sensitivityC + metabolicShift;

            boolean isRaining = precipProbMax >= umbrellaProb;
            String bottoms = perceivedC >= shortsC ? "shorts" : "long pants";
            String tops;
            if (perceivedC <= heavyJacketC) {
                tops = isRaining ? "Sweater & Waterproof Winter Coat" : "Sweater & Heavy Winter Coat";
            } else if (perceivedC <= jacketC) {
                tops = isRaining ? "Sweater & Rain Jacket" : "Sweater & Light Jacket";
            } else if (perceivedC <= sweaterC) {
                tops = isRaining ? "T-Shirt & Rain Jacket" : "Sweater / Hoodie";
            } else {
                tops = isRaining ? "T-Shirt & Rain Shell" : "T-Shirt";
            }

            StringBuilder body = new StringBuilder();
            body.append(tops).append(" with ").append(bottoms).append(".");
            if (isRaining) {
                body.append(" Rain likely (").append(precipProbMax).append("%) — bring an umbrella.");
            }
            if (perceivedC <= accessoriesC) {
                body.append(" Pack gloves & warm hat.");
            }

            double displayMin = isMetric ? tempMinC : (tempMinC * 9.0 / 5.0 + 32.0);
            double displayMax = isMetric ? tempMaxC : (tempMaxC * 9.0 / 5.0 + 32.0);
            String unitSym = isMetric ? "°C" : "°F";

            String title = String.format(
                Locale.US,
                "Today's Outfit (%d–%d%s) · %s",
                Math.round(displayMin),
                Math.round(displayMax),
                unitSym,
                locationName
            );

            postNotification(context, title, body.toString());
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        }
    }

    private float toCelsius(float value, boolean isMetric) {
        return isMetric ? value : (value - 32f) * 5f / 9f;
    }

    private double estimateUtciC(double tempC, double rh, double windKmh) {
        double windMs = Math.max(0.5, Math.min(17.0, windKmh / 3.6));
        double windDelta = Math.max(0.0, windMs - 0.5);
        double windEffect = tempC < 24.0
            ? -(0.55 + 1.15 * ((24.0 - tempC) / 24.0)) * Math.pow(windDelta, 0.68)
            : -0.35 * Math.pow(windDelta, 0.5);
        double es = 6.1094 * Math.exp((17.625 * tempC) / (tempC + 243.04));
        double vp = (Math.max(5.0, Math.min(100.0, rh)) / 100.0) * es;
        double humidityEffect = tempC >= 18.0
            ? 0.045 * Math.max(0.0, vp - 12.0) * (1.0 + (tempC - 18.0) * 0.075)
            : 0.0;
        return tempC + windEffect + humidityEffect;
    }

    private JSONObject fetchJson(String urlString) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlString).openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(12000);
        try {
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new IllegalStateException("Open-Meteo HTTP " + status);
            }
            BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();
            return new JSONObject(sb.toString());
        } finally {
            conn.disconnect();
        }
    }

    private void postNotification(Context context, String title, String body) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Daily Outfit Recommendations",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Morning outfit suggestions tailored to your local UTCI forecast.");
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        NotificationManagerCompat.from(context).notify(DAILY_WORKER_NOTIFICATION_ID, builder.build());
    }
}
