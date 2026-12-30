-keepclassmembers class uk.morndel.app.MainActivity$MorndelAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class uk.morndel.app.AlarmReceiver { *; }
-keep class uk.morndel.app.BootReceiver { *; }
-keep class uk.morndel.app.AudioForegroundService { *; }
-keep class uk.morndel.app.MorndelGlanceWidget { *; }
-keep class uk.morndel.app.MorndelWidgetReceiver { *; }
-keep class uk.morndel.app.MorndelQuickTileService { *; }
-keep class uk.morndel.app.AlarmClockScheduler { *; }
-keep class uk.morndel.app.AlarmRingService { *; }
