package com.wearcast.app;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.work.Constraints;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkInfo;
import androidx.work.WorkManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "WearCastNative")
public class WearCastNativePlugin extends Plugin {

    public static final String PREFS_NAME = "wearcast_bg_config";
    public static final String UNIQUE_WORK_NAME = "wearcast_daily_outfit_worker";

    @PluginMethod
    public void syncBackgroundWorker(PluginCall call) {
        Context context = getContext();
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        double lat = call.getDouble("lat", 0.0);
        double lon = call.getDouble("lon", 0.0);
        String locationName = call.getString("locationName", "Your Location");
        String notificationTime = call.getString("notificationTime", "07:00");
        String unitSystem = call.getString("unitSystem", "metric");
        double sensitivity = call.getDouble("sensitivity", 0.0);
        String activityProfile = call.getString("activityProfile", "casual");
        double shortsTemp = call.getDouble("shortsTemp", 22.0);
        double sweaterTemp = call.getDouble("sweaterTemp", 19.0);
        double jacketTemp = call.getDouble("jacketTemp", 14.0);
        double heavyJacketTemp = call.getDouble("heavyJacketTemp", 4.0);
        double accessoriesTemp = call.getDouble("accessoriesTemp", 0.0);
        int umbrellaProb = call.getInt("umbrellaProb", 40);
        String coveredUntilDate = call.getString("coveredUntilDate", "");

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean("enabled", enabled)
            .putString("lat", String.format(Locale.US, "%.4f", lat))
            .putString("lon", String.format(Locale.US, "%.4f", lon))
            .putString("locationName", locationName)
            .putString("notificationTime", notificationTime)
            .putString("unitSystem", unitSystem)
            .putFloat("sensitivity", (float) sensitivity)
            .putString("activityProfile", activityProfile)
            .putFloat("shortsTemp", (float) shortsTemp)
            .putFloat("sweaterTemp", (float) sweaterTemp)
            .putFloat("jacketTemp", (float) jacketTemp)
            .putFloat("heavyJacketTemp", (float) heavyJacketTemp)
            .putFloat("accessoriesTemp", (float) accessoriesTemp)
            .putInt("umbrellaProb", umbrellaProb)
            .putString("coveredUntilDate", coveredUntilDate)
            .apply();

        WorkManager workManager = WorkManager.getInstance(context);
        if (!enabled) {
            workManager.cancelUniqueWork(UNIQUE_WORK_NAME);
            JSObject result = new JSObject();
            result.put("scheduled", false);
            call.resolve(result);
            return;
        }

        long initialDelayMs = scheduleNextWorkerRun(context, notificationTime, coveredUntilDate);

        JSObject result = new JSObject();
        result.put("scheduled", true);
        result.put("nextRunHours", Math.round((initialDelayMs / 3600000.0) * 10.0) / 10.0);
        call.resolve(result);
    }

    @PluginMethod
    public void getReliabilityStatus(PluginCall call) {
        Context context = getContext();
        boolean exactAlarmGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            exactAlarmGranted = am != null && am.canScheduleExactAlarms();
        }

        boolean ignoringBattery = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            ignoringBattery = pm != null && pm.isIgnoringBatteryOptimizations(context.getPackageName());
        }

        boolean workerScheduled = false;
        try {
            List<WorkInfo> infos = WorkManager.getInstance(context)
                .getWorkInfosForUniqueWork(UNIQUE_WORK_NAME)
                .get(3, TimeUnit.SECONDS);
            for (WorkInfo info : infos) {
                if (
                    info.getState() == WorkInfo.State.ENQUEUED ||
                    info.getState() == WorkInfo.State.RUNNING
                ) {
                    workerScheduled = true;
                    break;
                }
            }
        } catch (Exception ignored) {
            workerScheduled = false;
        }

        JSObject result = new JSObject();
        result.put("exactAlarmGranted", exactAlarmGranted);
        result.put("ignoringBatteryOptimizations", ignoringBattery);
        result.put("workerScheduled", workerScheduled);
        call.resolve(result);
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        Context context = getContext();
        boolean opened = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                opened = true;
            }
        } catch (Exception e) {
            opened = openAppDetailsFallback(context);
        }

        JSObject result = new JSObject();
        result.put("opened", opened);
        call.resolve(result);
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        Context context = getContext();
        boolean opened = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                opened = true;
            } else {
                opened = true;
            }
        } catch (Exception e) {
            opened = openAppDetailsFallback(context);
        }

        JSObject result = new JSObject();
        result.put("opened", opened);
        call.resolve(result);
    }

    private boolean openAppDetailsFallback(Context context) {
        try {
            Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            fallback.setData(Uri.parse("package:" + context.getPackageName()));
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(fallback);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    public static int parseNotificationHour(String notificationTime) {
        try {
            String[] parts = notificationTime.split(":");
            return Math.max(0, Math.min(23, Integer.parseInt(parts[0])));
        } catch (Exception ignored) {
            return 7;
        }
    }

    /**
     * Schedules a single OneTimeWorkRequest for the exact morning of the first uncovered
     * calendar day (coveredUntilDate + 1 day), avoiding 14 days of wasted wakeups and
     * eliminating PeriodicWorkRequest clock drift across DST and Doze mode.
     */
    public static long scheduleNextWorkerRun(
        Context context,
        String notificationTime,
        String coveredUntilDate
    ) {
        long delayMs = computeNextUncoveredDelayMs(notificationTime, coveredUntilDate);

        Constraints constraints = new Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build();

        OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(DailyWeatherWorker.class)
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .setConstraints(constraints)
            .build();

        WorkManager.getInstance(context).enqueueUniqueWork(
            UNIQUE_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request
        );
        return delayMs;
    }

    private static long computeNextUncoveredDelayMs(String notificationTime, String coveredUntilDate) {
        int hour = 7;
        int minute = 0;
        try {
            String[] parts = notificationTime.split(":");
            hour = Math.max(0, Math.min(23, Integer.parseInt(parts[0])));
            minute = Math.max(0, Math.min(59, Integer.parseInt(parts[1])));
        } catch (Exception ignored) {
            // Keep 07:00 default
        }

        Calendar now = Calendar.getInstance();
        Calendar target = Calendar.getInstance();
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (coveredUntilDate != null && !coveredUntilDate.isEmpty()) {
            try {
                SimpleDateFormat isoDay = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                Date parsed = isoDay.parse(coveredUntilDate);
                if (parsed != null) {
                    Calendar afterCovered = Calendar.getInstance();
                    afterCovered.setTime(parsed);
                    afterCovered.add(Calendar.DAY_OF_YEAR, 1);
                    afterCovered.set(Calendar.HOUR_OF_DAY, hour);
                    afterCovered.set(Calendar.MINUTE, minute);
                    afterCovered.set(Calendar.SECOND, 0);
                    afterCovered.set(Calendar.MILLISECOND, 0);
                    if (afterCovered.after(now)) {
                        target = afterCovered;
                    }
                }
            } catch (Exception ignored) {
                // Fall back to next morning occurrence
            }
        }

        if (!target.after(now)) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }

        return Math.max(60_000L, target.getTimeInMillis() - now.getTimeInMillis());
    }
}
