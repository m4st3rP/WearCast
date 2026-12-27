package com.wearcast.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.work.ExistingWorkPolicy;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Daily self-rescheduling Android WorkManager worker that fetches live morning weather
 * from Open-Meteo at the user's configured notificationTime, posts a fresh outfit alert
 * using a deterministic date-based ID (cleanly replacing that day's offline fallback
 * Capacitor alarm with zero duplicates), and refreshes the Android Home Screen Widget.
 *
 * Also supports one-off widget-only refreshes triggered from the widget's refresh button.
 */
public class DailyWeatherWorker extends Worker {

    public static final String KEY_WIDGET_ONLY = "widget_only";
    private static final String CHANNEL_ID = "wearcast-daily";
    private static final int MAX_RETRY_ATTEMPTS = 3;

    private static final class HttpStatusException extends IOException {
        final int statusCode;

        HttpStatusException(int statusCode) {
            super("Open-Meteo HTTP " + statusCode);
            this.statusCode = statusCode;
        }
    }

    public DailyWeatherWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    private boolean hasNotificationPermission(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return (
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
            );
        }
        return true;
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences(
            WearCastNativePlugin.PREFS_NAME,
            Context.MODE_PRIVATE
        );

        boolean widgetOnly = getInputData().getBoolean(KEY_WIDGET_ONLY, false);
        boolean notificationsEnabled = prefs.getBoolean("enabled", false);

        if (!widgetOnly && !notificationsEnabled) {
            return Result.success();
        }

        String notificationTime = prefs.getString("notificationTime", "07:00");
        SimpleDateFormat isoDay = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String todayStr = isoDay.format(new Date());

        double lat;
        double lon;
        try {
            String latStr = prefs.getString("lat", null);
            String lonStr = prefs.getString("lon", null);
            if (latStr == null || lonStr == null) {
                return Result.failure();
            }
            lat = Double.parseDouble(latStr);
            lon = Double.parseDouble(lonStr);
            if (!Double.isFinite(lat) || !Double.isFinite(lon) || Math.abs(lat) > 90.0 || Math.abs(lon) > 180.0) {
                return Result.failure();
            }
        } catch (NumberFormatException e) {
            return Result.failure();
        }

        String locationName = prefs.getString("locationName", "Your Location");
        String unitSystem = prefs.getString("unitSystem", "metric");
        boolean isMetric = !"imperial".equals(unitSystem);
        int targetHour = WearCastNativePlugin.parseNotificationHour(notificationTime);

        String schedulePreset = prefs.getString("schedulePreset", "now");
        int customStart = prefs.getInt("customWindowStart", 8);
        int customEnd = prefs.getInt("customWindowEnd", 18);
        int[] windowHours = WearCastEngine.resolveScheduleWindowHours(
            schedulePreset,
            customStart,
            customEnd,
            targetHour
        );

        // Thresholds are persisted canonically in °C as exact decimal strings
        WearCastEngine.OutfitConfig config = new WearCastEngine.OutfitConfig(
            WearCastNativePlugin.readDoublePref(prefs, "shortsTemp", 22.0),
            WearCastNativePlugin.readDoublePref(prefs, "sweaterTemp", 19.0),
            WearCastNativePlugin.readDoublePref(prefs, "jacketTemp", 14.0),
            WearCastNativePlugin.readDoublePref(prefs, "heavyJacketTemp", 4.0),
            WearCastNativePlugin.readDoublePref(prefs, "accessoriesTemp", 0.0),
            prefs.getInt("umbrellaProb", 40),
            WearCastNativePlugin.readDoublePref(prefs, "sensitivity", 0.0),
            prefs.getString("activityProfile", "casual")
        );

        try {
            String apiUrl = new Uri.Builder()
                .scheme("https")
                .authority("api.open-meteo.com")
                .appendPath("v1")
                .appendPath("forecast")
                .appendQueryParameter("latitude", String.format(Locale.US, "%.4f", lat))
                .appendQueryParameter("longitude", String.format(Locale.US, "%.4f", lon))
                .appendQueryParameter(
                    "hourly",
                    "temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation,precipitation_probability,precipitation,uv_index,weather_code,is_day"
                )
                .appendQueryParameter(
                    "daily",
                    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
                )
                .appendQueryParameter("forecast_days", "1")
                .appendQueryParameter("timezone", "auto")
                .build()
                .toString();

            JSONObject json = fetchJson(apiUrl);
            JSONObject hourly = json.getJSONObject("hourly");
            JSONObject daily = json.getJSONObject("daily");

            JSONArray times = hourly.getJSONArray("time");
            JSONArray temps = hourly.getJSONArray("temperature_2m");
            JSONArray humidities = hourly.getJSONArray("relative_humidity_2m");
            JSONArray winds = hourly.getJSONArray("wind_speed_10m");
            JSONArray solars = hourly.getJSONArray("shortwave_radiation");
            JSONArray precipProbs = hourly.getJSONArray("precipitation_probability");
            JSONArray precips = hourly.optJSONArray("precipitation");
            JSONArray uvs = hourly.getJSONArray("uv_index");
            JSONArray weatherCodes = hourly.optJSONArray("weather_code");
            JSONArray isDays = hourly.getJSONArray("is_day");

            int startHour = windowHours[0];
            int endHour = windowHours[1];

            List<Integer> wakingHours = new ArrayList<>();
            List<Double> wakingUtcIs = new ArrayList<>();
            List<Integer> wakingPrecips = new ArrayList<>();
            List<Double> wakingPrecipMms = new ArrayList<>();
            List<Double> wakingWinds = new ArrayList<>();
            List<Double> wakingUvs = new ArrayList<>();
            List<Integer> wakingCodes = new ArrayList<>();
            List<Boolean> wakingIsDays = new ArrayList<>();

            int maxPrecip = 0;
            double maxPrecipMm = 0.0;
            double maxWind = 0.0;
            double maxDayUv = 0.0;
            int heavyCode = -1;

            for (int i = 0; i < times.length(); i++) {
                String t = times.optString(i, "");
                int hour = extractHour(t);
                if (hour < startHour || hour > endHour) continue;

                double windKmh = winds.optDouble(i, 8.0);
                int precip = (int) Math.round(precipProbs.optDouble(i, 0.0));
                double precipMm = precips != null ? precips.optDouble(i, 0.0) : 0.0;
                double uv = uvs.optDouble(i, 0.0);
                int code = weatherCodes != null ? weatherCodes.optInt(i, 2) : 2;
                boolean isDay = isDays.optInt(i, 1) == 1;

                double utciC = WearCastEngine.calculateUtciCelsius(
                    temps.optDouble(i, 15.0),
                    humidities.optDouble(i, 55.0),
                    windKmh,
                    solars.optDouble(i, 0.0)
                );

                wakingHours.add(hour);
                wakingUtcIs.add(utciC);
                wakingPrecips.add(precip);
                wakingPrecipMms.add(precipMm);
                wakingWinds.add(windKmh);
                wakingUvs.add(uv);
                wakingCodes.add(code);
                wakingIsDays.add(isDay);

                maxPrecip = Math.max(maxPrecip, precip);
                maxPrecipMm = Math.max(maxPrecipMm, precipMm);
                maxWind = Math.max(maxWind, windKmh);
                if (isDay) {
                    maxDayUv = Math.max(maxDayUv, uv);
                }
                if (heavyCode == -1 && WearCastEngine.isHeavyPrecipCode(code)) {
                    heavyCode = code;
                }
            }

            int n = wakingUtcIs.size();
            int[] hourArr = new int[n];
            double[] utciArr = new double[n];
            int[] precipArr = new int[n];
            double[] precipMmArr = new double[n];
            double[] windArr = new double[n];
            double[] uvArr = new double[n];
            int[] codeArr = new int[n];
            boolean[] isDayArr = new boolean[n];
            for (int i = 0; i < n; i++) {
                hourArr[i] = wakingHours.get(i);
                utciArr[i] = wakingUtcIs.get(i);
                precipArr[i] = wakingPrecips.get(i);
                precipMmArr[i] = wakingPrecipMms.get(i);
                windArr[i] = wakingWinds.get(i);
                uvArr[i] = wakingUvs.get(i);
                codeArr[i] = wakingCodes.get(i);
                isDayArr[i] = wakingIsDays.get(i);
            }
            double representativeUtciC = WearCastEngine.computeRepresentativeDayUtci(utciArr);

            JSONArray maxTemps = daily.getJSONArray("temperature_2m_max");
            JSONArray minTemps = daily.getJSONArray("temperature_2m_min");
            JSONArray dailyCodes = daily.optJSONArray("weather_code");
            double tempMaxC = maxTemps.optDouble(0, 18.0);
            double tempMinC = minTemps.optDouble(0, 10.0);
            int dailyCode = dailyCodes != null ? dailyCodes.optInt(0, 2) : (n > 0 ? codeArr[0] : 2);

            String dominantKind = WearCastEngine.resolveDominantPrecipKind(codeArr);
            int repCode = heavyCode >= 0 ? heavyCode : dailyCode;

            WearCastEngine.OutfitResult outfit = WearCastEngine.evaluateOutfit(
                representativeUtciC,
                maxPrecip,
                maxWind,
                maxDayUv,
                repCode,
                maxPrecipMm,
                "none".equals(dominantKind) ? null : dominantKind,
                config
            );

            String body = WearCastEngine.buildDaySummary(
                outfit,
                hourArr,
                utciArr,
                precipArr,
                windArr,
                uvArr,
                isDayArr,
                codeArr,
                precipMmArr,
                isMetric,
                config
            );

            double displayMin = isMetric ? tempMinC : (tempMinC * 9.0 / 5.0 + 32.0);
            double displayMax = isMetric ? tempMaxC : (tempMaxC * 9.0 / 5.0 + 32.0);
            String unitSym = isMetric ? "°C" : "°F";
            String tempRange = String.format(
                Locale.US,
                "%d–%d%s",
                Math.round(displayMin),
                Math.round(displayMax),
                unitSym
            );

            String title = String.format(
                Locale.US,
                "Today's Outfit (%s) · %s",
                tempRange,
                locationName
            );

            // Always refresh the Android Home Screen Widget with today's fresh forecast
            String alertText = outfit.isFreezingPrecip
                ? "Freezing rain — traction boots advised"
                : outfit.isSnowing
                    ? String.format(Locale.US, "Snow %d%% · %s", maxPrecip, outfit.footwear)
                    : outfit.isRaining && outfit.isUmbrellaUnsafeWind
                        ? "Windy rain — hooded shell, skip umbrella"
                        : outfit.isRaining
                            ? String.format(Locale.US, "Rain %d%% · %s", maxPrecip, outfit.footwear)
                            : !outfit.accessories.isEmpty()
                                ? "Bring: " + String.join(", ", outfit.accessories)
                                : outfit.footwear;

            SimpleDateFormat timeFmt = new SimpleDateFormat("HH:mm", Locale.US);
            WearCastWidgetProvider.saveAndRefreshWidget(
                context,
                locationName,
                WearCastEngine.getConditionLabel(dailyCode),
                outfit.tops,
                outfit.bottoms,
                "Feels " + WearCastEngine.formatTempFromCelsius(outfit.perceivedUtciC, isMetric),
                tempRange,
                alertText,
                timeFmt.format(new Date())
            );

            if (!widgetOnly && notificationsEnabled && hasNotificationPermission(context)) {
                int notificationId = WearCastEngine.notificationIdForDate(todayStr);
                postNotification(context, notificationId, title, body);
            }

            if (!widgetOnly) {
                // Schedule tomorrow's fresh morning run without cancelling this executing worker
                WearCastNativePlugin.scheduleNextDailyWorkerRun(
                    context,
                    notificationTime,
                    ExistingWorkPolicy.APPEND_OR_REPLACE
                );
            }
            return Result.success();
        } catch (HttpStatusException e) {
            if (e.statusCode >= 500 && getRunAttemptCount() < MAX_RETRY_ATTEMPTS) {
                return Result.retry();
            }
            if (!widgetOnly) {
                WearCastNativePlugin.scheduleNextDailyWorkerRun(
                    context,
                    notificationTime,
                    ExistingWorkPolicy.APPEND_OR_REPLACE
                );
            }
            return Result.failure();
        } catch (JSONException e) {
            if (!widgetOnly) {
                WearCastNativePlugin.scheduleNextDailyWorkerRun(
                    context,
                    notificationTime,
                    ExistingWorkPolicy.APPEND_OR_REPLACE
                );
            }
            return Result.failure();
        } catch (IOException e) {
            if (getRunAttemptCount() < MAX_RETRY_ATTEMPTS) {
                return Result.retry();
            }
            if (!widgetOnly) {
                WearCastNativePlugin.scheduleNextDailyWorkerRun(
                    context,
                    notificationTime,
                    ExistingWorkPolicy.APPEND_OR_REPLACE
                );
            }
            return Result.failure();
        }
    }

    private int extractHour(String isoTime) {
        int tIdx = isoTime.indexOf('T');
        if (tIdx == -1 || isoTime.length() < tIdx + 3) return 12;
        try {
            return Integer.parseInt(isoTime.substring(tIdx + 1, tIdx + 3));
        } catch (NumberFormatException e) {
            return 12;
        }
    }

    private JSONObject fetchJson(String urlString) throws IOException, JSONException {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlString).openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(12000);
        try {
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new HttpStatusException(status);
            }
            StringBuilder sb = new StringBuilder();
            try (
                BufferedReader reader = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8)
                )
            ) {
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
            }
            return new JSONObject(sb.toString());
        } finally {
            conn.disconnect();
        }
    }

    private void postNotification(Context context, int notificationId, String title, String body) {
        if (!hasNotificationPermission(context)) {
            return;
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
            .setSmallIcon(R.drawable.ic_stat_wearcast)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        NotificationManagerCompat.from(context).notify(notificationId, builder.build());
    }
}
