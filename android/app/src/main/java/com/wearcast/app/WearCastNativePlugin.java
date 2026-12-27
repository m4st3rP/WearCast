package com.wearcast.app;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.Data;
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
import com.google.common.util.concurrent.ListenableFuture;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "WearCastNative")
public class WearCastNativePlugin extends Plugin {

    public static final String PREFS_NAME = "wearcast_bg_config";
    public static final String UNIQUE_WORK_NAME = "wearcast_daily_outfit_worker";
    public static final String WIDGET_REFRESH_WORK_NAME = "wearcast_widget_refresh_once";

    /**
     * Reads a double preference persisted as a canonical String (avoiding float precision drift)
     * while remaining backward-compatible with legacy Float entries written by earlier versions.
     */
    public static double readDoublePref(SharedPreferences prefs, String key, double fallback) {
        Object raw = prefs.getAll().get(key);
        if (raw instanceof String) {
            try {
                double parsed = Double.parseDouble((String) raw);
                if (Double.isFinite(parsed)) return parsed;
            } catch (NumberFormatException ignored) {
                return fallback;
            }
        } else if (raw instanceof Number) {
            double val = ((Number) raw).doubleValue();
            if (Double.isFinite(val)) return val;
        }
        return fallback;
    }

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
        String schedulePreset = call.getString("schedulePreset", "now");
        int customWindowStart = call.getInt("customWindowStart", 8);
        int customWindowEnd = call.getInt("customWindowEnd", 18);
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
            .putString("sensitivity", Double.toString(sensitivity))
            .putString("activityProfile", activityProfile)
            .putString("schedulePreset", schedulePreset)
            .putInt("customWindowStart", customWindowStart)
            .putInt("customWindowEnd", customWindowEnd)
            .putString("shortsTemp", Double.toString(shortsTemp))
            .putString("sweaterTemp", Double.toString(sweaterTemp))
            .putString("jacketTemp", Double.toString(jacketTemp))
            .putString("heavyJacketTemp", Double.toString(heavyJacketTemp))
            .putString("accessoriesTemp", Double.toString(accessoriesTemp))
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

        // Schedule fresh daily morning worker (deduplicates with Capacitor's offline 14-day fallback)
        long initialDelayMs = scheduleNextDailyWorkerRun(
            context,
            notificationTime,
            ExistingWorkPolicy.REPLACE
        );

        JSObject result = new JSObject();
        result.put("scheduled", true);
        result.put("nextRunHours", Math.round((initialDelayMs / 3600000.0) * 10.0) / 10.0);
        call.resolve(result);
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        Context context = getContext();
        String cityName = call.getString("cityName", "WearCast");
        String conditionLabel = call.getString("conditionLabel", "Daily Forecast");
        String tops = call.getString("tops", "Open WearCast for outfit");
        String bottoms = call.getString("bottoms", "");
        String feltTempText = call.getString("feltTempText", "");
        String tempRangeText = call.getString("tempRangeText", "");
        String alertText = call.getString("alertText", "");
        String updatedAt = call.getString("updatedAt", "");

        WearCastWidgetProvider.saveAndRefreshWidget(
            context,
            cityName,
            conditionLabel,
            tops,
            bottoms,
            feltTempText,
            tempRangeText,
            alertText,
            updatedAt
        );

        JSObject result = new JSObject();
        result.put("updated", true);
        call.resolve(result);
    }

    @PluginMethod
    public void getReliabilityStatus(PluginCall call) {
        Context context = getContext();
        final boolean exactAlarmGranted;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            exactAlarmGranted = am != null && am.canScheduleExactAlarms();
        } else {
            exactAlarmGranted = true;
        }

        final boolean ignoringBattery;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            ignoringBattery = pm != null && pm.isIgnoringBatteryOptimizations(context.getPackageName());
        } else {
            ignoringBattery = true;
        }

        ListenableFuture<List<WorkInfo>> future = WorkManager.getInstance(context)
            .getWorkInfosForUniqueWork(UNIQUE_WORK_NAME);

        future.addListener(
            () -> {
                boolean workerScheduled = false;
                try {
                    List<WorkInfo> infos = future.get();
                    if (infos != null) {
                        for (WorkInfo info : infos) {
                            if (
                                info.getState() == WorkInfo.State.ENQUEUED ||
                                info.getState() == WorkInfo.State.RUNNING
                            ) {
                                workerScheduled = true;
                                break;
                            }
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
            },
            ContextCompat.getMainExecutor(context)
        );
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
     * Schedules a single OneTimeWorkRequest for the next daily morning occurrence of
     * notificationTime so fresh live weather is fetched every morning without PeriodicWorkRequest
     * clock drift across DST or Doze mode.
     */
    public static long scheduleNextDailyWorkerRun(
        Context context,
        String notificationTime,
        ExistingWorkPolicy policy
    ) {
        long delayMs = WearCastEngine.computeNextDailyDelayMs(
            notificationTime,
            System.currentTimeMillis(),
            TimeZone.getDefault()
        );

        Constraints constraints = new Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build();

        OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(DailyWeatherWorker.class)
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .setConstraints(constraints)
            .build();

        WorkManager.getInstance(context).enqueueUniqueWork(UNIQUE_WORK_NAME, policy, request);
        return delayMs;
    }

    /**
     * Triggers an immediate one-off background fetch to refresh the Home Screen Widget.
     */
    public static void triggerImmediateWidgetRefresh(Context context) {
        Constraints constraints = new Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build();

        Data inputData = new Data.Builder()
            .putBoolean(DailyWeatherWorker.KEY_WIDGET_ONLY, true)
            .build();

        OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(DailyWeatherWorker.class)
            .setConstraints(constraints)
            .setInputData(inputData)
            .build();

        WorkManager.getInstance(context).enqueueUniqueWork(
            WIDGET_REFRESH_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request
        );
    }

    /**
     * Legacy compatibility entry point forwarding to daily scheduling.
     */
    public static long scheduleNextWorkerRun(
        Context context,
        String notificationTime,
        String coveredUntilDate,
        ExistingWorkPolicy policy
    ) {
        return scheduleNextDailyWorkerRun(context, notificationTime, policy);
    }
}
