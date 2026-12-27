package com.wearcast.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/**
 * Glanceable 4x2 Android Home Screen Widget displaying today's WearCast headline outfit,
 * UTCI felt temperature, high/low range, and weather advisory. Tapping the body launches
 * MainActivity; tapping the refresh badge triggers a one-off DailyWeatherWorker update.
 */
public class WearCastWidgetProvider extends AppWidgetProvider {

    public static final String WIDGET_PREFS = "wearcast_widget_data";
    public static final String ACTION_REFRESH_WIDGET = "com.wearcast.app.ACTION_REFRESH_WIDGET";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_REFRESH_WIDGET.equals(intent.getAction())) {
            WearCastNativePlugin.triggerImmediateWidgetRefresh(context);
            updateAllWidgets(context);
        }
    }

    public static void saveAndRefreshWidget(
        Context context,
        String cityName,
        String conditionLabel,
        String tops,
        String bottoms,
        String feltTempText,
        String tempRangeText,
        String alertText,
        String updatedAt
    ) {
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
        prefs.edit()
            .putString("cityName", cityName != null ? cityName : "WearCast")
            .putString("conditionLabel", conditionLabel != null ? conditionLabel : "")
            .putString("tops", tops != null ? tops : "Open WearCast")
            .putString("bottoms", bottoms != null ? bottoms : "")
            .putString("feltTempText", feltTempText != null ? feltTempText : "")
            .putString("tempRangeText", tempRangeText != null ? tempRangeText : "")
            .putString("alertText", alertText != null ? alertText : "")
            .putString("updatedAt", updatedAt != null ? updatedAt : "")
            .apply();

        updateAllWidgets(context);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        ComponentName component = new ComponentName(context, WearCastWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids == null || ids.length == 0) return;
        for (int id : ids) {
            updateSingleWidget(context, manager, id);
        }
    }

    private static void updateSingleWidget(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
        String cityName = prefs.getString("cityName", "WearCast");
        String conditionLabel = prefs.getString("conditionLabel", "Daily Outfit Forecast");
        String tops = prefs.getString("tops", "Open WearCast to sync");
        String bottoms = prefs.getString("bottoms", "Tap to load your local forecast");
        String feltTempText = prefs.getString("feltTempText", "--");
        String tempRangeText = prefs.getString("tempRangeText", "");
        String alertText = prefs.getString("alertText", "UTCI thermal clothing guidance");
        String updatedAt = prefs.getString("updatedAt", "");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_wearcast);
        views.setTextViewText(R.id.widget_city, cityName);
        views.setTextViewText(
            R.id.widget_meta,
            tempRangeText.isEmpty() ? conditionLabel : (conditionLabel + " · " + tempRangeText)
        );
        views.setTextViewText(R.id.widget_felt_temp, feltTempText);
        views.setTextViewText(R.id.widget_tops, tops);
        views.setTextViewText(R.id.widget_bottoms, bottoms);
        views.setTextViewText(R.id.widget_alert, alertText);
        views.setTextViewText(
            R.id.widget_refresh,
            updatedAt.isEmpty() ? "Refresh" : ("Synced " + updatedAt + " · Refresh")
        );

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent launchPending = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, launchPending);

        Intent refreshIntent = new Intent(context, WearCastWidgetProvider.class);
        refreshIntent.setAction(ACTION_REFRESH_WIDGET);
        PendingIntent refreshPending = PendingIntent.getBroadcast(
            context,
            1,
            refreshIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
