package uk.morndel.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import java.util.Calendar

object AlarmClockScheduler {
    private const val PREF_NAME = "morndel_alarms"
    private const val KEY_JSON = "alarms_json"
    private const val KEY_IDS = "scheduled_ids"

    fun syncAll(context: Context, alarmsJson: String) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return

        val oldIds = prefs.getStringSet(KEY_IDS, emptySet()) ?: emptySet()
        for (oldId in oldIds) {
            val pi = buildFirePendingIntent(context, oldId, "", 5, true, PendingIntent.FLAG_NO_CREATE)
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }

        prefs.edit().putString(KEY_JSON, alarmsJson).apply()
        val newIds = mutableSetOf<String>()
        val now = System.currentTimeMillis()

        try {
            val arr = JSONArray(alarmsJson)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val id = obj.optString("id", "al_$i")
                val label = obj.optString("label", "MORNDEL Alarm")
                val snoozeMins = obj.optInt("snoozeMins", 5).coerceIn(1, 60)
                val vibrate = obj.optBoolean("vibrate", true)
                val daysArr = obj.optJSONArray("days")
                val isRepeating = daysArr != null && daysArr.length() > 0
                var triggerAt = obj.optLong("nextFireMs", obj.optLong("triggerAtMs", 0L))

                // Only recompute future recurring occurrence for repeating alarms (never ghost-reschedule fired one-offs)
                if (triggerAt <= now + 1000 && isRepeating && obj.has("hour") && obj.has("minute")) {
                    triggerAt = computeNextDeviceClockMs(
                        obj.optInt("hour", 7),
                        obj.optInt("minute", 0),
                        daysArr
                    )
                }
                if (triggerAt <= now + 1000) continue

                scheduleSingleExactClock(context, am, id, label, snoozeMins, vibrate, triggerAt)
                newIds.add(id)
            }
        } catch (_: Exception) {}

        prefs.edit().putStringSet(KEY_IDS, newIds).apply()
    }

    fun rescheduleAll(context: Context) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, "") ?: ""
        if (raw.isNotBlank()) syncAll(context, raw)
    }

    fun rescheduleRepeatingOnly(context: Context, firedAlarmId: String) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, "") ?: ""
        if (raw.isBlank()) return
        try {
            val arr = JSONArray(raw)
            val kept = JSONArray()
            val now = System.currentTimeMillis()
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val id = obj.optString("id", "")
                val daysArr = obj.optJSONArray("days")
                val isRepeating = daysArr != null && daysArr.length() > 0
                if (id == firedAlarmId && !isRepeating) {
                    // One-off alarm just fired: do NOT re-arm it
                    continue
                }
                if (id == firedAlarmId && isRepeating && obj.has("hour") && obj.has("minute")) {
                    val nextMs = computeNextDeviceClockMs(obj.optInt("hour", 7), obj.optInt("minute", 0), daysArr, now + 61_000L)
                    if (nextMs > now + 1000) {
                        obj.put("nextFireMs", nextMs)
                        obj.put("triggerAtMs", nextMs)
                        kept.put(obj)
                    }
                } else {
                    kept.put(obj)
                }
            }
            syncAll(context, kept.toString())
        } catch (_: Exception) {}
    }

    fun scheduleSnooze(context: Context, alarmId: String, label: String, snoozeMins: Int, vibrate: Boolean) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val triggerAt = System.currentTimeMillis() + snoozeMins.coerceIn(1, 60) * 60_000L
        val cleanLabel = label.replace(Regex("""\s*\(Snoozed\)$"""), "")
        scheduleSingleExactClock(context, am, "${alarmId}_snooze", "$cleanLabel (Snoozed)", snoozeMins, vibrate, triggerAt)
    }

    private fun scheduleSingleExactClock(
        context: Context,
        am: AlarmManager,
        id: String,
        label: String,
        snoozeMins: Int,
        vibrate: Boolean,
        triggerAtMs: Long
    ) {
        val firePi = buildFirePendingIntent(
            context, id, label, snoozeMins, vibrate,
            PendingIntent.FLAG_UPDATE_CURRENT
        ) ?: return

        val showIntent = Intent(context, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("morndel_alarm_id", id)
        }
        val showPi = PendingIntent.getActivity(
            context, id.hashCode() xor 0x3333, showIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
            } else {
                am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMs, showPi), firePi)
            }
        } catch (_: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
        }
    }

    private fun buildFirePendingIntent(
        context: Context,
        id: String,
        label: String,
        snoozeMins: Int,
        vibrate: Boolean,
        baseFlags: Int
    ): PendingIntent? {
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_FIRE
            putExtra("alarm_id", id)
            putExtra("alarm_label", label)
            putExtra("snooze_mins", snoozeMins)
            putExtra("vibrate", vibrate)
        }
        return PendingIntent.getBroadcast(
            context, id.hashCode(), intent, baseFlags or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun computeNextDeviceClockMs(
        hour: Int,
        minute: Int,
        daysArr: JSONArray?,
        minMs: Long = System.currentTimeMillis() + 1000L
    ): Long {
        val allowed = mutableSetOf<Int>()
        if (daysArr != null) {
            for (i in 0 until daysArr.length()) {
                val jsDow = daysArr.optInt(i, -1)
                if (jsDow in 0..6) allowed.add(jsDow + 1)
            }
        }
        val cal = Calendar.getInstance()
        for (offset in 0..7) {
            val c = (cal.clone() as Calendar).apply {
                add(Calendar.DAY_OF_YEAR, offset)
                set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
                set(Calendar.MINUTE, minute.coerceIn(0, 59))
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (c.timeInMillis <= minMs) continue
            if (allowed.isEmpty() || allowed.contains(c.get(Calendar.DAY_OF_WEEK))) {
                return c.timeInMillis
            }
        }
        return 0L
    }
}
