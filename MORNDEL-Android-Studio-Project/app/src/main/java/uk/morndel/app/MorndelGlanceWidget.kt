package uk.morndel.app

import android.content.Context
import android.content.Intent
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import org.json.JSONObject

class MorndelGlanceWidget : GlanceAppWidget() {

    override val sizeMode: SizeMode = SizeMode.Responsive(
        setOf(
            DpSize(180.dp, 110.dp),
            DpSize(270.dp, 140.dp)
        )
    )

    private fun buildActionIntent(context: Context, openAction: String): Intent {
        return Intent(context, MainActivity::class.java).apply {
            action = "uk.morndel.app.WIDGET_ACTION_$openAction"
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra("morndel_open_action", openAction)
        }
    }

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val prefs = context.getSharedPreferences("morndel_widget", Context.MODE_PRIVATE)
        val raw = prefs.getString("snapshot_json", "") ?: ""
        val snap = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }

        val focusTop = snap.optString("priorityTop", "Tap to open Focus Now")
        val nextEv = snap.optString("nextEvent", "Today is clear")
        val timerLbl = snap.optString("timerLabel", "Timer Ready")
        val safeDaily = snap.optString("safeDaily", "")
        val score = snap.optInt("companionScore", 72)
        val moodIcon = snap.optString("moodIcon", "🌿")
        val moodLabel = snap.optString("moodLabel", "Steady")
        val streakDays = snap.optInt("streakDays", 1)
        val audioPlaying = snap.optBoolean("audioPlaying", false)
        val circleCount = snap.optInt("circleCount", 0)
        val coopLive = snap.optBoolean("coopLive", false)
        val updatedClock = snap.optString("updatedClock", "")
        val isDark = snap.optBoolean("isDark", true)

        val bgCol = ColorProvider(if (isDark) Color(0xFF071022) else Color(0xFFF4F7FB))
        val cardCol = ColorProvider(if (isDark) Color(0xFF101D36) else Color(0xFFFFFFFF))
        val pillCol = ColorProvider(if (isDark) Color(0xFF13333A) else Color(0xFFE0F5F2))
        val accentCol = ColorProvider(if (isDark) Color(0xFF00F5C8) else Color(0xFF008578))
        val textCol = ColorProvider(if (isDark) Color(0xFFF8FBFF) else Color(0xFF070C18))
        val softCol = ColorProvider(if (isDark) Color(0xFFABC0DC) else Color(0xFF475569))

        val openFocus = buildActionIntent(context, "priority_now")
        val openTimer = buildActionIntent(context, "timer")
        val openBreathe = buildActionIntent(context, "breathe")
        val toggleAudio = buildActionIntent(context, "audio_toggle")
        val openCircle = buildActionIntent(context, "circle")
        val openCheckIn = buildActionIntent(context, "checkin")

        provideContent {
            val size = LocalSize.current
            val isWide = size.width >= 245.dp

            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(bgCol)
                    .cornerRadius(18.dp)
                    .padding(11.dp)
            ) {
                Row(
                    modifier = GlanceModifier.fillMaxWidth().clickable(actionStartActivity(openCheckIn)),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "MORNDEL",
                        style = TextStyle(color = accentCol, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                    )
                    Spacer(modifier = GlanceModifier.width(6.dp))
                    Text(
                        text = "$score/100 · $moodIcon $moodLabel",
                        style = TextStyle(color = softCol, fontWeight = FontWeight.Medium, fontSize = 11.sp),
                        maxLines = 1
                    )
                    if (updatedClock.isNotBlank() && isWide) {
                        Spacer(modifier = GlanceModifier.defaultWeight())
                        Text(
                            text = updatedClock,
                            style = TextStyle(color = softCol, fontSize = 10.sp)
                        )
                    }
                }

                Spacer(modifier = GlanceModifier.height(6.dp))

                Column(
                    modifier = GlanceModifier
                        .fillMaxWidth()
                        .background(cardCol)
                        .cornerRadius(12.dp)
                        .padding(horizontal = 10.dp, vertical = 8.dp)
                        .clickable(actionStartActivity(openFocus))
                ) {
                    Text(
                        text = focusTop,
                        style = TextStyle(color = textCol, fontWeight = FontWeight.Bold, fontSize = 14.sp),
                        maxLines = 1
                    )
                    Spacer(modifier = GlanceModifier.height(2.dp))
                    Text(
                        text = nextEv,
                        style = TextStyle(color = softCol, fontSize = 11.sp),
                        maxLines = 1
                    )
                }

                Spacer(modifier = GlanceModifier.height(7.dp))

                Row(
                    modifier = GlanceModifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = GlanceModifier
                            .defaultWeight()
                            .background(pillCol)
                            .cornerRadius(10.dp)
                            .padding(vertical = 6.dp, horizontal = 4.dp)
                            .clickable(actionStartActivity(openTimer)),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = if (timerLbl.length > 10) "⏱ Timer" else "⏱ $timerLbl",
                            style = TextStyle(color = accentCol, fontWeight = FontWeight.Bold, fontSize = 10.sp),
                            maxLines = 1
                        )
                    }
                    Spacer(modifier = GlanceModifier.width(5.dp))
                    Column(
                        modifier = GlanceModifier
                            .defaultWeight()
                            .background(pillCol)
                            .cornerRadius(10.dp)
                            .padding(vertical = 6.dp, horizontal = 4.dp)
                            .clickable(actionStartActivity(openBreathe)),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "🌬 Reset",
                            style = TextStyle(color = accentCol, fontWeight = FontWeight.Bold, fontSize = 10.sp),
                            maxLines = 1
                        )
                    }
                    Spacer(modifier = GlanceModifier.width(5.dp))
                    Column(
                        modifier = GlanceModifier
                            .defaultWeight()
                            .background(pillCol)
                            .cornerRadius(10.dp)
                            .padding(vertical = 6.dp, horizontal = 4.dp)
                            .clickable(actionStartActivity(toggleAudio)),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = if (audioPlaying) "⏸ Audio" else "▶ Audio",
                            style = TextStyle(color = accentCol, fontWeight = FontWeight.Bold, fontSize = 10.sp),
                            maxLines = 1
                        )
                    }
                    if (isWide) {
                        Spacer(modifier = GlanceModifier.width(5.dp))
                        Column(
                            modifier = GlanceModifier
                                .defaultWeight()
                                .background(pillCol)
                                .cornerRadius(10.dp)
                                .padding(vertical = 6.dp, horizontal = 4.dp)
                                .clickable(actionStartActivity(openCircle)),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            val circleLbl = when {
                                coopLive -> "🫧 Live"
                                circleCount > 0 -> "🫂 $circleCount"
                                else -> "🫂 Circle"
                            }
                            Text(
                                text = circleLbl,
                                style = TextStyle(color = accentCol, fontWeight = FontWeight.Bold, fontSize = 10.sp),
                                maxLines = 1
                            )
                        }
                    }
                }

                if (safeDaily.isNotBlank() || streakDays > 0) {
                    Spacer(modifier = GlanceModifier.height(5.dp))
                    val foot = if (safeDaily.isNotBlank()) "🔥 ${streakDays}d streak · $safeDaily" else "🔥 ${streakDays}d streak · 100% On-Device"
                    Text(
                        text = foot,
                        style = TextStyle(color = softCol, fontSize = 10.sp),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

class MorndelWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = MorndelGlanceWidget()
}
