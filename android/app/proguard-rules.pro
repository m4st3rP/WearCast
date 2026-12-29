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

# Keep RoomDatabase and App Startup Initializer no-arg constructors under AGP 9 strict R8 mode
-keep class * extends androidx.room.RoomDatabase {
    <init>();
}
-keep class * extends androidx.startup.Initializer {
    <init>();
}
