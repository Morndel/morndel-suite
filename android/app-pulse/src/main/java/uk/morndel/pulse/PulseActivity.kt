package uk.morndel.pulse
import android.view.KeyEvent; import uk.morndel.core.MainActivityBase
class PulseActivity : MainActivityBase() {
    override fun getFlavorName(): String = BuildConfig.FLAVOR
    override fun onStopActiveAlarmRequested() { AlarmRingService.stopActiveAlarm(this) }
    override fun onResume() { super.onResume(); if (AlarmRingService.isRingingNow) AlarmRingService.stopActiveAlarm(this) }
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (AlarmRingService.isRingingNow && (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP)) { AlarmRingService.stopActiveAlarm(this); return true }
        return super.dispatchKeyEvent(event)
    }
}
