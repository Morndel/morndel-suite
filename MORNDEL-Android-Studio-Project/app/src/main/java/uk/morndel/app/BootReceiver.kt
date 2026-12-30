package uk.morndel.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // Re-sync all persisted MORNDEL exact alarms onto the device hardware clock
        // after reboot, clock change, timezone travel, or app update.
        AlarmClockScheduler.rescheduleAll(context)
    }
}
