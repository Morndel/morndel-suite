package uk.morndel.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

class AlarmRingService : Service() {

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopActiveAlarm(applicationContext)
            stopSelf()
            return START_NOT_STICKY
        }

        // Always silence any previously ringing instance first so audio can never stack or leak
        silenceAudioHardwareOnly(applicationContext)

        val alarmId = intent?.getStringExtra("alarm_id") ?: "alarm"
        val label = intent?.getStringExtra("alarm_label")?.ifBlank { "MORNDEL Alarm" } ?: "MORNDEL Alarm"
        val snoozeMins = (intent?.getIntExtra("snooze_mins", 5) ?: 5).coerceIn(1, 60)
        val shouldVibrate = intent?.getBooleanExtra("vibrate", true) ?: true

        isRingingNow = true
        postRespectfulAlarmNotification(alarmId, label, snoozeMins, shouldVibrate)
        acquireBriefWakeLock(applicationContext)
        startStoppableAlarmAudio(applicationContext, shouldVibrate)
        scheduleAutoSilenceFailsafe(applicationContext, label)

        return START_NOT_STICKY
    }

    private fun postRespectfulAlarmNotification(
        alarmId: String,
        label: String,
        snoozeMins: Int,
        vibrate: Boolean
    ) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(
                CHANNEL_ID,
                "MORNDEL Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Stoppable alarm notifications that respect your Android system UI"
                setSound(null, null) // Audio is controlled directly by our stoppable MediaPlayer/Ringtone
                enableVibration(false)
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            nm?.createNotificationChannel(ch)
        }

        val openIntent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("morndel_alarm_id", alarmId)
        }
        val openPi = PendingIntent.getActivity(
            this, alarmId.hashCode() xor 0x5555, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopPi = PendingIntent.getBroadcast(
            this, alarmId.hashCode() xor 0x1111,
            Intent(this, AlarmReceiver::class.java)
                .setAction(AlarmReceiver.ACTION_DISMISS)
                .putExtra("alarm_id", alarmId),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val snoozePi = PendingIntent.getBroadcast(
            this, alarmId.hashCode() xor 0x2222,
            Intent(this, AlarmReceiver::class.java)
                .setAction(AlarmReceiver.ACTION_SNOOZE)
                .putExtra("alarm_id", alarmId)
                .putExtra("alarm_label", label)
                .putExtra("snooze_mins", snoozeMins)
                .putExtra("vibrate", vibrate),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Respectful push alarm: dismissible by Stop button, Snooze button, swiping away, OR tapping notification.
        // Never hijacks the Android lock screen or blocks the taskbar/navigation bar.
        val notif = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_tile_focus)
            .setContentTitle("⏰ $label")
            .setContentText("Tap Stop, Snooze, or swipe away to silence")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(false)
            .setAutoCancel(true)
            .setContentIntent(openPi)
            .setDeleteIntent(stopPi)
            .addAction(0, "🛑 Stop Alarm", stopPi)
            .addAction(0, "😴 Snooze ${snoozeMins}m", snoozePi)
            .build()

        val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIF_ID, notif, fgsType)
    }

    override fun onDestroy() {
        silenceAudioHardwareOnly(applicationContext)
        try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE) } catch (_: Exception) {}
        super.onDestroy()
    }

    companion object {
        const val ACTION_STOP = "uk.morndel.app.STOP_ALARM_RING"
        const val NOTIF_ID = 2801
        const val MISSED_NOTIF_ID = 2802
        const val CHANNEL_ID = "morndel_alarms_v2"
        private const val AUTO_STOP_MS = 60_000L

        @Volatile
        var isRingingNow: Boolean = false
            private set

        private val lock = Any()
        private var mediaPlayer: MediaPlayer? = null
        private var fallbackRingtone: Ringtone? = null
        private var wakeLock: PowerManager.WakeLock? = null
        private val mainHandler = Handler(Looper.getMainLooper())
        private var autoStopRunnable: Runnable? = null

        fun stopActiveAlarm(context: Context) {
            val appCtx = context.applicationContext
            silenceAudioHardwareOnly(appCtx)
            try {
                val nm = appCtx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                nm?.cancel(NOTIF_ID)
            } catch (_: Exception) {}
            try {
                appCtx.stopService(Intent(appCtx, AlarmRingService::class.java))
            } catch (_: Exception) {}
        }

        private fun silenceAudioHardwareOnly(appCtx: Context) {
            synchronized(lock) {
                isRingingNow = false
                autoStopRunnable?.let { mainHandler.removeCallbacks(it) }
                autoStopRunnable = null

                try {
                    mediaPlayer?.let { mp ->
                        if (mp.isPlaying) mp.stop()
                        mp.reset()
                        mp.release()
                    }
                } catch (_: Exception) {}
                mediaPlayer = null

                try {
                    fallbackRingtone?.stop()
                } catch (_: Exception) {}
                fallbackRingtone = null

                try {
                    cancelVibration(appCtx)
                } catch (_: Exception) {}

                try {
                    wakeLock?.let { if (it.isHeld) it.release() }
                } catch (_: Exception) {}
                wakeLock = null
            }
        }

        private fun acquireBriefWakeLock(appCtx: Context) {
            synchronized(lock) {
                try {
                    val pm = appCtx.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
                    wakeLock?.let { if (it.isHeld) it.release() }
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "morndel:AlarmWakeLock").apply {
                        acquire(AUTO_STOP_MS + 5_000L)
                    }
                } catch (_: Exception) {}
            }
        }

        private fun startStoppableAlarmAudio(appCtx: Context, shouldVibrate: Boolean) {
            synchronized(lock) {
                val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

                var started = false
                if (uri != null) {
                    try {
                        val mp = MediaPlayer().apply {
                            setAudioAttributes(
                                AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_ALARM)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                    .build()
                            )
                            setDataSource(appCtx, uri)
                            isLooping = true
                            prepare()
                            start()
                        }
                        mediaPlayer = mp
                        started = true
                    } catch (_: Exception) {
                        mediaPlayer = null
                    }
                }

                if (!started && uri != null) {
                    try {
                        val rt = RingtoneManager.getRingtone(appCtx, uri)
                        if (rt != null) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                                rt.audioAttributes = AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_ALARM)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                    .build()
                            }
                            rt.play()
                            fallbackRingtone = rt
                        }
                    } catch (_: Exception) {}
                }

                if (shouldVibrate) {
                    try {
                        val vib = getVibrator(appCtx)
                        val pattern = longArrayOf(0, 450, 400, 450, 800)
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            vib?.vibrate(VibrationEffect.createWaveform(pattern, 0))
                        } else {
                            @Suppress("DEPRECATION")
                            vib?.vibrate(pattern, 0)
                        }
                    } catch (_: Exception) {}
                }
            }
        }

        private fun scheduleAutoSilenceFailsafe(appCtx: Context, label: String) {
            synchronized(lock) {
                autoStopRunnable?.let { mainHandler.removeCallbacks(it) }
                val r = Runnable {
                    stopActiveAlarm(appCtx)
                    postQuietMissedNotification(appCtx, label)
                }
                autoStopRunnable = r
                mainHandler.postDelayed(r, AUTO_STOP_MS)
            }
        }

        private fun postQuietMissedNotification(appCtx: Context, label: String) {
            try {
                val nm = appCtx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
                val openPi = PendingIntent.getActivity(
                    appCtx, 2802,
                    Intent(appCtx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                val notif = NotificationCompat.Builder(appCtx, CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_tile_focus)
                    .setContentTitle("⏰ Alarm silenced: $label")
                    .setContentText("Auto-silenced after 60s. Tap to open MORNDEL.")
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .setAutoCancel(true)
                    .setSilent(true)
                    .setContentIntent(openPi)
                    .build()
                nm.notify(MISSED_NOTIF_ID, notif)
            } catch (_: Exception) {}
        }

        private fun getVibrator(appCtx: Context): Vibrator? {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (appCtx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                appCtx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
        }

        private fun cancelVibration(appCtx: Context) {
            getVibrator(appCtx)?.cancel()
        }
    }
}
