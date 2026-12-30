package uk.morndel.pulse
import android.app.AlarmManager; import android.app.PendingIntent; import android.content.Context; import android.content.Intent; import android.os.Build
object AlarmClockScheduler {
    private val SNOOZE_SUFFIX = Regex("""\s*\(Snoozed\)$""")
    fun cleanLabel(raw: String): String = raw.replace(SNOOZE_SUFFIX, "").trim()
    fun scheduleExact(context: Context, alarmId: Int, triggerAtMs: Long, label: String) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, AlarmReceiver::class.java).apply { action = AlarmReceiver.ACTION_RING; putExtra("alarm_id", alarmId); putExtra("alarm_label", cleanLabel(label)) }
        val pi = PendingIntent.getBroadcast(context, alarmId, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val showPi = PendingIntent.getActivity(context, alarmId + 10000, Intent(context, PulseActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMs, showPi), pi)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
    }
}
