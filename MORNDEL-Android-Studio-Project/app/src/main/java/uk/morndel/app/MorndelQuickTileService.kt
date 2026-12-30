package uk.morndel.app

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.annotation.RequiresApi
import org.json.JSONObject

private fun readWidgetSnapshot(ctx: Context): JSONObject {
    val prefs = ctx.getSharedPreferences("morndel_widget", Context.MODE_PRIVATE)
    val raw = prefs.getString("snapshot_json", "") ?: ""
    return try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
}

@RequiresApi(Build.VERSION_CODES.N)
private fun TileService.launchMorndelTileAction(openAction: String, reqCode: Int) {
    val intent = Intent(this, MainActivity::class.java).apply {
        action = "uk.morndel.app.QS_TILE_$openAction"
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        putExtra("morndel_open_action", openAction)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        val pi = PendingIntent.getActivity(
            this,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        startActivityAndCollapse(pi)
    } else {
        @Suppress("DEPRECATION")
        startActivityAndCollapse(intent)
    }
}

@RequiresApi(Build.VERSION_CODES.N)
class MorndelQuickTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        val snap = readWidgetSnapshot(this)
        val timerRunning = snap.optBoolean("timerRunning", false)
        val timerLbl = snap.optString("timerLabel", "")
        val score = snap.optInt("companionScore", 72)
        val active = timerRunning || snap.optInt("priorityCount", 0) > 0
        qsTile?.apply {
            label = "Focus Now"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                subtitle = if (timerRunning && timerLbl.isNotBlank()) timerLbl else "Score $score/100"
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                stateDescription = if (active) "Focus Active" else "Ready"
            }
            state = if (active) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
            updateTile()
        }
    }

    override fun onClick() {
        super.onClick()
        launchMorndelTileAction("priority_now", 2702)
    }
}

@RequiresApi(Build.VERSION_CODES.N)
class MorndelCalmResetTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        val snap = readWidgetSnapshot(this)
        val moodIcon = snap.optString("moodIcon", "🌿")
        val moodLbl = snap.optString("moodLabel", "Steady")
        qsTile?.apply {
            label = "Calm Reset"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                subtitle = "$moodIcon $moodLbl"
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                stateDescription = "60s Breath & Reset"
            }
            state = Tile.STATE_INACTIVE
            updateTile()
        }
    }

    override fun onClick() {
        super.onClick()
        launchMorndelTileAction("breathe", 2703)
    }
}

@RequiresApi(Build.VERSION_CODES.N)
class MorndelAudioTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        val snap = readWidgetSnapshot(this)
        val playing = snap.optBoolean("audioPlaying", false)
        val title = snap.optString("audioTitle", "Radio & Music")
        qsTile?.apply {
            label = "MORNDEL Audio"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                subtitle = if (playing) title else "Tap to play"
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                stateDescription = if (playing) "Playing" else "Paused"
            }
            state = if (playing) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
            updateTile()
        }
    }

    override fun onClick() {
        super.onClick()
        launchMorndelTileAction("audio_toggle", 2704)
    }
}
