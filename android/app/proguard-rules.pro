# WearCast R8 / ProGuard keep rules

# Keep Capacitor bridge plugin classes and @PluginMethod entrypoints invoked via reflection
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keep class com.wearcast.app.WearCastNativePlugin { *; }

# Keep WorkManager Worker subclass instantiated via reflection
-keep class com.wearcast.app.DailyWeatherWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}

# Keep AppWidgetProvider receiver for release builds
-keep class com.wearcast.app.WearCastWidgetProvider { *; }
