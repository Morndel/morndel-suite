package uk.morndel.reset
import android.app.NotificationChannel; import android.app.NotificationManager; import android.app.Service; import android.content.Context; import android.content.Intent; import android.content.pm.ServiceInfo; import android.os.Build; import android.os.IBinder; import androidx.core.app.NotificationCompat; import androidx.core.app.ServiceCompat
class AudioForegroundService : Service() {
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (Build.VERSION.SDK_INT >= 26) (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(NotificationChannel("morndel_reset_audio", "MORNDEL Reset Playback", NotificationManager.IMPORTANCE_LOW))
        val notif = NotificationCompat.Builder(this, "morndel_reset_audio").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("MORNDEL Reset").setContentText("Background playback active").build()
        ServiceCompat.startForeground(this, 36403, notif, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        return START_NOT_STICKY
    }
    override fun onBind(intent: Intent?): IBinder? = null
}
