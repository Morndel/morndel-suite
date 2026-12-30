package uk.morndel.pulse
import android.content.BroadcastReceiver; import android.content.Context; import android.content.Intent; import androidx.core.content.ContextCompat
class AlarmReceiver : BroadcastReceiver() {
    companion object { const val ACTION_RING = "uk.morndel.pulse.ACTION_RING"; const val ACTION_DISMISS = "uk.morndel.pulse.ACTION_DISMISS"; const val ACTION_SNOOZE = "uk.morndel.pulse.ACTION_SNOOZE" }
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_DISMISS -> AlarmRingService.stopActiveAlarm(context)
            ACTION_SNOOZE -> { AlarmRingService.stopActiveAlarm(context); AlarmClockScheduler.scheduleExact(context, 9991, System.currentTimeMillis() + 300_000L, "${intent.getStringExtra("alarm_label") ?: "Alarm"} (Snoozed)") }
            ACTION_RING -> ContextCompat.startForegroundService(context, Intent(context, AlarmRingService::class.java).putExtra("alarm_label", intent.getStringExtra("alarm_label") ?: "MORNDEL Pulse Alarm"))
        }
    }
}
