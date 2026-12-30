package uk.morndel.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: ACTION_FIRE
        val alarmId = intent.getStringExtra("alarm_id") ?: "alarm"
        val label = intent.getStringExtra("alarm_label") ?: "MORNDEL Alarm"
        val snoozeMins = intent.getIntExtra("snooze_mins", 5).coerceIn(1, 60)
        val vibrate = intent.getBooleanExtra("vibrate", true)

        when (action) {
            ACTION_DISMISS -> {
                AlarmRingService.stopActiveAlarm(context)
            }
            ACTION_SNOOZE -> {
                AlarmRingService.stopActiveAlarm(context)
                AlarmClockScheduler.scheduleSnooze(context, alarmId, label, snoozeMins, vibrate)
            }
            else -> {
                val svc = Intent(context, AlarmRingService::class.java).apply {
                    putExtra("alarm_id", alarmId)
                    putExtra("alarm_label", label)
                    putExtra("snooze_mins", snoozeMins)
                    putExtra("vibrate", vibrate)
                }
                ContextCompat.startForegroundService(context, svc)
                // Only re-arm explicit repeating schedules; never re-arm a fired one-off alarm
                AlarmClockScheduler.rescheduleRepeatingOnly(context, alarmId)
            }
        }
    }

    companion object {
        const val ACTION_FIRE = "uk.morndel.app.FIRE_EXACT_ALARM"
        const val ACTION_DISMISS = "uk.morndel.app.DISMISS_EXACT_ALARM"
        const val ACTION_SNOOZE = "uk.morndel.app.SNOOZE_EXACT_ALARM"
    }
}
