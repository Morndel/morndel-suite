package uk.morndel.pulse
import android.app.NotificationChannel; import android.app.NotificationManager; import android.app.PendingIntent; import android.app.Service
import android.content.Context; import android.content.Intent; import android.content.pm.ServiceInfo; import android.media.Ringtone; import android.media.RingtoneManager
import android.os.Build; import android.os.Handler; import android.os.IBinder; import android.os.Looper; import androidx.core.app.NotificationCompat; import androidx.core.app.ServiceCompat
class AlarmRingService : Service() {
    companion object {
        private const val CHANNEL_ID = "morndel_pulse_alarms"; private const val NOTIF_ID = 36401; const val AUTO_STOP_MS = 60_000L
        @Volatile var isRingingNow: Boolean = false; private var activeInstance: AlarmRingService? = null; private var activeRingtone: Ringtone? = null
        @Synchronized fun stopActiveAlarm(context: Context) {
            isRingingNow = false; try { activeRingtone?.stop() } catch (_: Throwable) {}; activeRingtone = null
            activeInstance?.stopSelf(); activeInstance = null
            (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIF_ID)
        }
    }
    private val handler = Handler(Looper.getMainLooper())
    private val autoSilence = Runnable { stopActiveAlarm(applicationContext) }
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        activeInstance = this; isRingingNow = true
        val label = intent?.getStringExtra("alarm_label") ?: "MORNDEL Pulse Alarm"
        if (Build.VERSION.SDK_INT >= 26) (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(NotificationChannel(CHANNEL_ID, "Pulse Alarms", NotificationManager.IMPORTANCE_HIGH))
        val stopPi = PendingIntent.getBroadcast(this, 1, Intent(this, AlarmReceiver::class.java).setAction(AlarmReceiver.ACTION_DISMISS), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val snoozePi = PendingIntent.getBroadcast(this, 2, Intent(this, AlarmReceiver::class.java).setAction(AlarmReceiver.ACTION_SNOOZE).putExtra("alarm_label", label), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notif = NotificationCompat.Builder(this, CHANNEL_ID).setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(label).setContentText("Tap Stop or swipe away to silence · Auto-stops in 60s").setOngoing(false).setAutoCancel(true).setDeleteIntent(stopPi).addAction(0, "Stop Alarm", stopPi).addAction(0, "Snooze 5m", snoozePi).build()
        ServiceCompat.startForeground(this, NOTIF_ID, notif, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        try { val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION); activeRingtone = RingtoneManager.getRingtone(this, uri)?.also { it.play() } } catch (_: Throwable) {}
        handler.removeCallbacks(autoSilence); handler.postDelayed(autoSilence, AUTO_STOP_MS)
        return START_NOT_STICKY
    }
    override fun onDestroy() { handler.removeCallbacks(autoSilence); super.onDestroy() }
    override fun onBind(intent: Intent?): IBinder? = null
}
