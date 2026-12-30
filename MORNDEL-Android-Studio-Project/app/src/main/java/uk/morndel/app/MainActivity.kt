package uk.morndel.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.NotificationManager
import android.app.StatusBarManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.graphics.drawable.Icon
import android.service.quicksettings.TileService
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.AlarmClock
import android.provider.Settings
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.glance.appwidget.updateAll
import androidx.webkit.WebViewAssetLoader
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.max
import kotlin.math.roundToInt

class MainActivity : AppCompatActivity() {

    private lateinit var rootLayout: LinearLayout
    private lateinit var topBarSpacer: View
    private lateinit var bottomBarSpacer: View
    private lateinit var leftEdgeSpacer: View
    private lateinit var rightEdgeSpacer: View
    private lateinit var webView: WebView

    private var appReady = false
    private var pendingDeepAction: String? = null
    private var pendingAlarmId: String? = null
    private var lastInsetTop = 0
    private var lastInsetRight = 0
    private var lastInsetBottom = 0
    private var lastInsetLeft = 0
    private val ioScope = CoroutineScope(Dispatchers.IO)

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
            val save = pm?.isPowerSaveMode == true
            evalJs("window.onAndroidPowerChanged && window.onAndroidPowerChanged($save);")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        val sysNight = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        val initBg = Color.parseColor("#03060c")

        // Frame-1 fallback heights from Android system resources so the WebView NEVER overlaps
        // the top clock/status bar or bottom Back/Home/Multiscreen controls even for 1 millisecond.
        val initTopPx = getSystemDimenPx("status_bar_height", dpToPx(28))
        val initBottomPx = getSystemDimenPx("navigation_bar_height", dpToPx(48))

        // Physical 3x3 native border layout:
        // [ topBarSpacer ] -> solid native view occupying status bar + cutout + top pull-down shade
        // [ leftEdgeSpacer | webView (weight=1) | rightEdgeSpacer ] -> WebView strictly boxed inside safe viewport
        // [ bottomBarSpacer ] -> solid native view occupying nav bar (Back/Home/Recents or gesture pill) + IME
        rootLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            clipChildren = true
            clipToPadding = true
            setBackgroundColor(initBg)
        }

        topBarSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, initTopPx)
            setBackgroundColor(initBg)
            isClickable = false
            isFocusable = false
        }

        val middleRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f)
            clipChildren = true
            clipToPadding = true
            setBackgroundColor(initBg)
        }

        leftEdgeSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT)
            setBackgroundColor(initBg)
            isClickable = false
            isFocusable = false
        }

        webView = WebView(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f)
            setBackgroundColor(initBg)
        }

        rightEdgeSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT)
            setBackgroundColor(initBg)
            isClickable = false
            isFocusable = false
        }

        bottomBarSpacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, initBottomPx)
            setBackgroundColor(initBg)
            isClickable = false
            isFocusable = false
        }

        middleRow.addView(leftEdgeSpacer)
        middleRow.addView(webView)
        middleRow.addView(rightEdgeSpacer)

        rootLayout.addView(topBarSpacer)
        rootLayout.addView(middleRow)
        rootLayout.addView(bottomBarSpacer)

        setContentView(rootLayout)
        applySystemBarChrome(initBg, true)

        // Attach WindowInsets listener to rootLayout and force dispatch as soon as attached to window
        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { _, insets ->
            applyWindowInsetsToSpacers(insets)
            WindowInsetsCompat.CONSUMED
        }
        rootLayout.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) {
                ViewCompat.getRootWindowInsets(v)?.let { applyWindowInsetsToSpacers(it) }
                ViewCompat.requestApplyInsets(v)
            }
            override fun onViewDetachedFromWindow(v: View) {}
        })
        rootLayout.post {
            ViewCompat.getRootWindowInsets(rootLayout)?.let { applyWindowInsetsToSpacers(it) }
            ViewCompat.requestApplyInsets(rootLayout)
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val origin = request.origin?.toString() ?: ""
                    if (origin.startsWith("https://appassets.androidplatform.net")) {
                        request.grant(request.resources)
                    } else {
                        request.deny()
                    }
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)
        }

        webView.addJavascriptInterface(MorndelAndroidBridge(), "MorndelAndroid")

        // Respectful Android Back navigation: step back inside MORNDEL first; when on Today root, exit cleanly to OS
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (AlarmRingService.isRingingNow) {
                    AlarmRingService.stopActiveAlarm(this@MainActivity)
                    evalJs("window.stopAllMorndelAlarms && window.stopAllMorndelAlarms();")
                    return
                }
                webView.evaluateJavascript("(function(){try{return !!(window.handleAndroidBack&&window.handleAndroidBack());}catch(e){return false;}})()") { res ->
                    if (res != "true") {
                        moveTaskToBack(true)
                    }
                }
            }
        })

        ContextCompat.registerReceiver(
            this,
            powerReceiver,
            IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        pendingDeepAction = intent?.getStringExtra("morndel_open_action")
        pendingAlarmId = intent?.getStringExtra("morndel_alarm_id")
        if (AlarmRingService.isRingingNow || !pendingAlarmId.isNullOrBlank()) {
            AlarmRingService.stopActiveAlarm(this)
        }
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun applyWindowInsetsToSpacers(insets: WindowInsetsCompat) {
        val visible = insets.getInsets(
            WindowInsetsCompat.Type.systemBars() or
                WindowInsetsCompat.Type.displayCutout() or
                WindowInsetsCompat.Type.tappableElement() or
                WindowInsetsCompat.Type.mandatorySystemGestures() or
                WindowInsetsCompat.Type.ime()
        )
        val stable = insets.getInsetsIgnoringVisibility(
            WindowInsetsCompat.Type.systemBars() or
                WindowInsetsCompat.Type.displayCutout()
        )

        val topPx = max(visible.top, stable.top)
        val bottomPx = max(visible.bottom, stable.bottom)
        val leftPx = max(visible.left, stable.left)
        val rightPx = max(visible.right, stable.right)

        if (topPx != lastInsetTop || bottomPx != lastInsetBottom || leftPx != lastInsetLeft || rightPx != lastInsetRight) {
            lastInsetTop = topPx
            lastInsetBottom = bottomPx
            lastInsetLeft = leftPx
            lastInsetRight = rightPx

            (topBarSpacer.layoutParams as? LinearLayout.LayoutParams)?.let { lp ->
                if (lp.height != topPx) {
                    lp.height = topPx
                    topBarSpacer.layoutParams = lp
                }
            }
            (bottomBarSpacer.layoutParams as? LinearLayout.LayoutParams)?.let { lp ->
                if (lp.height != bottomPx) {
                    lp.height = bottomPx
                    bottomBarSpacer.layoutParams = lp
                }
            }
            (leftEdgeSpacer.layoutParams as? LinearLayout.LayoutParams)?.let { lp ->
                if (lp.width != leftPx) {
                    lp.width = leftPx
                    leftEdgeSpacer.layoutParams = lp
                }
            }
            (rightEdgeSpacer.layoutParams as? LinearLayout.LayoutParams)?.let { lp ->
                if (lp.width != rightPx) {
                    lp.width = rightPx
                    rightEdgeSpacer.layoutParams = lp
                }
            }
            rootLayout.requestLayout()
            pushEdgeMetricsToJs()
        }
    }

    private fun pushEdgeMetricsToJs() {
        val density = resources.displayMetrics.density.coerceAtLeast(1f)
        val tDp = (lastInsetTop / density).roundToInt()
        val rDp = (lastInsetRight / density).roundToInt()
        val bDp = (lastInsetBottom / density).roundToInt()
        val lDp = (lastInsetLeft / density).roundToInt()
        evalJs("window.__morndelSyncAndroidEdges && window.__morndelSyncAndroidEdges($tDp,$rDp,$bDp,$lDp);")
    }

    private fun dpToPx(dp: Int): Int = (dp * resources.displayMetrics.density).roundToInt()

    private fun getSystemDimenPx(name: String, fallbackPx: Int): Int {
        return try {
            val id = resources.getIdentifier(name, "dimen", "android")
            if (id > 0) resources.getDimensionPixelSize(id).coerceAtLeast(0) else fallbackPx
        } catch (_: Exception) {
            fallbackPx
        }
    }

    override fun onResume() {
        super.onResume()
        ViewCompat.getRootWindowInsets(rootLayout)?.let { applyWindowInsetsToSpacers(it) }
        ViewCompat.requestApplyInsets(rootLayout)
        if (AlarmRingService.isRingingNow) {
            AlarmRingService.stopActiveAlarm(this)
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            ViewCompat.getRootWindowInsets(rootLayout)?.let { applyWindowInsetsToSpacers(it) }
            ViewCompat.requestApplyInsets(rootLayout)
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        rootLayout.post {
            ViewCompat.getRootWindowInsets(rootLayout)?.let { applyWindowInsetsToSpacers(it) }
            ViewCompat.requestApplyInsets(rootLayout)
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN &&
            (event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || event.keyCode == KeyEvent.KEYCODE_VOLUME_UP)
        ) {
            if (AlarmRingService.isRingingNow) {
                AlarmRingService.stopActiveAlarm(this)
                evalJs("window.stopAllMorndelAlarms && window.stopAllMorndelAlarms();")
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val act = intent.getStringExtra("morndel_open_action")
        if (!act.isNullOrBlank()) dispatchDeepAction(act)
        val alarmId = intent.getStringExtra("morndel_alarm_id")
        if (!alarmId.isNullOrBlank()) {
            AlarmRingService.stopActiveAlarm(this)
            val safe = JSONObject.quote(alarmId)
            evalJs("window.triggerAndroidWakeAlarm && window.triggerAndroidWakeAlarm($safe);")
        }
    }

    override fun onDestroy() {
        try { unregisterReceiver(powerReceiver) } catch (_: Exception) {}
        webView.destroy()
        super.onDestroy()
    }

    private fun applySystemBarChrome(bgColor: Int, isDark: Boolean) {
        try {
            rootLayout.setBackgroundColor(bgColor)
            topBarSpacer.setBackgroundColor(bgColor)
            bottomBarSpacer.setBackgroundColor(bgColor)
            leftEdgeSpacer.setBackgroundColor(bgColor)
            rightEdgeSpacer.setBackgroundColor(bgColor)
            webView.setBackgroundColor(bgColor)
            @Suppress("DEPRECATION")
            window.statusBarColor = bgColor
            @Suppress("DEPRECATION")
            window.navigationBarColor = bgColor
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                window.isNavigationBarContrastEnforced = true
            }
            WindowCompat.getInsetsController(window, window.decorView).apply {
                isAppearanceLightStatusBars = !isDark
                isAppearanceLightNavigationBars = !isDark
            }
        } catch (_: Exception) {}
    }

    private fun evalJs(js: String) {
        runOnUiThread {
            if (::webView.isInitialized) webView.evaluateJavascript(js, null)
        }
    }

    private fun dispatchDeepAction(act: String) {
        if (!appReady) {
            pendingDeepAction = act
            return
        }
        val safe = JSONObject.quote(act)
        evalJs("window.onAndroidRoutineTriggered && window.onAndroidRoutineTriggered($safe);")
    }

    private fun completeAppReady() {
        appReady = true
        pushEdgeMetricsToJs()
        pendingDeepAction?.let {
            pendingDeepAction = null
            dispatchDeepAction(it)
        }
        pendingAlarmId?.let {
            pendingAlarmId = null
            AlarmRingService.stopActiveAlarm(this@MainActivity)
            val safe = JSONObject.quote(it)
            evalJs("window.triggerAndroidWakeAlarm && window.triggerAndroidWakeAlarm($safe);")
        }
    }

    inner class MorndelAndroidBridge {
        @JavascriptInterface
        fun onAppReady() {
            completeAppReady()
        }

        @JavascriptInterface
        fun onAppReady(startupMs: Double) {
            completeAppReady()
        }

        @JavascriptInterface
        fun syncThemeChrome(bgHex: String, isDark: Boolean) {
            runOnUiThread {
                try {
                    val col = Color.parseColor(bgHex)
                    applySystemBarChrome(col, isDark)
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun syncWidgetSnapshot(jsonStr: String) {
            getSharedPreferences("morndel_widget", Context.MODE_PRIVATE)
                .edit().putString("snapshot_json", jsonStr).apply()
            ioScope.launch {
                try { MorndelGlanceWidget().updateAll(this@MainActivity) } catch (_: Exception) {}
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    val tiles = listOf(
                        MorndelQuickTileService::class.java,
                        MorndelCalmResetTileService::class.java,
                        MorndelAudioTileService::class.java
                    )
                    for (cls in tiles) {
                        try {
                            TileService.requestListeningState(
                                this@MainActivity,
                                ComponentName(this@MainActivity, cls)
                            )
                        } catch (_: Exception) {}
                    }
                }
            }
        }

        @JavascriptInterface
        fun requestPinWidget(): Boolean {
            return try {
                val awm = AppWidgetManager.getInstance(this@MainActivity)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && awm.isRequestPinAppWidgetSupported) {
                    awm.requestPinAppWidget(
                        ComponentName(this@MainActivity, MorndelWidgetReceiver::class.java),
                        null,
                        null
                    )
                } else false
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun requestAddQuickTile(tileKey: String): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return false
            return try {
                val sbm = getSystemService(StatusBarManager::class.java) ?: return false
                val (cls, lbl, ico) = when (tileKey) {
                    "breathe" -> Triple(MorndelCalmResetTileService::class.java, "Calm Reset", R.drawable.ic_tile_breathe)
                    "audio" -> Triple(MorndelAudioTileService::class.java, "MORNDEL Audio", R.drawable.ic_tile_audio)
                    else -> Triple(MorndelQuickTileService::class.java, "Focus Now", R.drawable.ic_tile_focus)
                }
                sbm.requestAddTileService(
                    ComponentName(this@MainActivity, cls),
                    lbl,
                    Icon.createWithResource(this@MainActivity, ico),
                    mainExecutor
                ) { _ -> }
                true
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun requestBiometricAuth(reason: String, cbId: String) {
            runOnUiThread {
                val bm = BiometricManager.from(this@MainActivity)
                val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.DEVICE_CREDENTIAL
                if (bm.canAuthenticate(authenticators) != BiometricManager.BIOMETRIC_SUCCESS) {
                    evalJs("window.__morndelNativeBioCb && window.__morndelNativeBioCb(${JSONObject.quote(cbId)}, false, 'unavailable');")
                    return@runOnUiThread
                }
                val executor = ContextCompat.getMainExecutor(this@MainActivity)
                val prompt = BiometricPrompt(this@MainActivity, executor, object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        evalJs("window.__morndelNativeBioCb && window.__morndelNativeBioCb(${JSONObject.quote(cbId)}, true, 'ok');")
                    }
                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        evalJs("window.__morndelNativeBioCb && window.__morndelNativeBioCb(${JSONObject.quote(cbId)}, false, ${JSONObject.quote(errString.toString())});")
                    }
                })
                val info = BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock MORNDEL")
                    .setSubtitle(reason.ifBlank { "Verify your identity to unlock your private vault" })
                    .setAllowedAuthenticators(authenticators)
                    .build()
                prompt.authenticate(info)
            }
        }

        @JavascriptInterface
        fun updateAudioService(playing: Boolean, title: String, subtitle: String) {
            val intent = Intent(this@MainActivity, AudioForegroundService::class.java).apply {
                putExtra("playing", playing)
                putExtra("title", title)
                putExtra("subtitle", subtitle)
            }
            if (playing) {
                ContextCompat.startForegroundService(this@MainActivity, intent)
            } else {
                stopService(intent)
            }
        }

        @JavascriptInterface
        fun syncExactAlarms(alarmsJson: String) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && alarmsJson.length > 4) {
                val granted = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!granted) {
                    runOnUiThread {
                        try {
                            ActivityCompat.requestPermissions(
                                this@MainActivity,
                                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                                2810
                            )
                        } catch (_: Exception) {}
                    }
                }
            }
            AlarmClockScheduler.syncAll(this@MainActivity, alarmsJson)
        }

        @JavascriptInterface
        fun stopNativeAlarm() {
            AlarmRingService.stopActiveAlarm(this@MainActivity)
        }

        @JavascriptInterface
        fun addToDeviceClock(hour: Int, minute: Int, label: String, daysJson: String): Boolean {
            return try {
                val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
                    putExtra(AlarmClock.EXTRA_HOUR, hour.coerceIn(0, 23))
                    putExtra(AlarmClock.EXTRA_MINUTES, minute.coerceIn(0, 59))
                    putExtra(AlarmClock.EXTRA_MESSAGE, label.ifBlank { "MORNDEL Alarm" })
                    putExtra(AlarmClock.EXTRA_SKIP_UI, false)
                    val daysList = arrayListOf<Int>()
                    try {
                        val arr = JSONArray(daysJson)
                        for (i in 0 until arr.length()) {
                            val d = arr.optInt(i, -1)
                            if (d in 0..6) daysList.add(d + 1)
                        }
                    } catch (_: Exception) {}
                    if (daysList.isNotEmpty()) putIntegerArrayListExtra(AlarmClock.EXTRA_DAYS, daysList)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
                true
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun syncWakeRoutines(routinesJson: String) {
            getSharedPreferences("morndel_routines", Context.MODE_PRIVATE)
                .edit().putString("routines_json", routinesJson).apply()
        }

        @JavascriptInterface
        fun getWakeAutomationStatus(): String {
            val am = getSystemService(Context.ALARM_SERVICE) as? AlarmManager
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            val exactOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) am?.canScheduleExactAlarms() == true else true
            val dndOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) nm?.isNotificationPolicyAccessGranted == true else true
            return JSONObject()
                .put("exactAlarms", exactOk)
                .put("dndAccess", dndOk)
                .put("sdkInt", Build.VERSION.SDK_INT)
                .toString()
        }

        @JavascriptInterface
        fun openAndroidPermission(kind: String) {
            runOnUiThread {
                val intent = when (kind) {
                    "exact_alarm" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM) else Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
                    "dnd" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS) else Intent(Settings.ACTION_SETTINGS)
                    else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
                }
                try { startActivity(intent) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun runWakeRoutineNow(routineId: String) {
            dispatchDeepAction(routineId)
        }

        @JavascriptInterface
        fun restoreWakeAudioAndDnd() {
            try {
                val audio = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
                audio?.ringerMode = AudioManager.RINGER_MODE_NORMAL
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun performHaptic(kind: String) {
            try {
                val vib = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
                val ms = if (kind == "milestone") 36L else 14L
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vib.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    @Suppress("DEPRECATION")
                    vib.vibrate(ms)
                }
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun setScreenPrivacyFlag(secure: Boolean) {
            runOnUiThread {
                if (secure) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
            }
        }

        @JavascriptInterface
        fun setKeepScreenOn(keep: Boolean) {
            runOnUiThread {
                if (keep) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }

        @JavascriptInterface
        fun isPowerSaveMode(): Boolean {
            val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
            return pm?.isPowerSaveMode == true
        }

        @JavascriptInterface
        fun getHardwareDeviceId(): String {
            return Settings.Secure.getString(contentResolver, Settings.Secure.ANDROID_ID) ?: "morndel-android"
        }

        @JavascriptInterface
        fun getFrameMetricsSummary(): String {
            return JSONObject().put("status", "ok").put("api", Build.VERSION.SDK_INT).toString()
        }

        @JavascriptInterface
        fun saveNativeVault(payload: String): Boolean {
            return try {
                File(filesDir, "morndel_native_vault.json").writeText(payload)
                true
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun loadNativeVault(): String {
            return try {
                val f = File(filesDir, "morndel_native_vault.json")
                if (f.exists()) f.readText() else ""
            } catch (_: Exception) { "" }
        }

        @JavascriptInterface
        fun pickRestoreNativeVault() {
            val data = loadNativeVault()
            evalJs("window.__morndelNativeVaultRestored && window.__morndelNativeVaultRestored(${JSONObject.quote(data)});")
        }

        @JavascriptInterface
        fun fetchOfficialData(urlStr: String, cbId: String) {
            ioScope.launch {
                try {
                    if (!urlStr.startsWith("https://")) throw SecurityException("HTTPS required")
                    val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 9000
                        readTimeout = 9000
                        setRequestProperty("User-Agent", "MORNDEL/36.4.0")
                    }
                    val body = conn.inputStream.bufferedReader().use { it.readText() }
                    evalJs("window.__morndelNativeFetchCb && window.__morndelNativeFetchCb(${JSONObject.quote(cbId)}, true, ${JSONObject.quote(body)});")
                } catch (e: Exception) {
                    evalJs("window.__morndelNativeFetchCb && window.__morndelNativeFetchCb(${JSONObject.quote(cbId)}, false, ${JSONObject.quote(e.message ?: "error")});")
                }
            }
        }

        @JavascriptInterface
        fun fetchIcyMetadata(streamUrl: String, cbId: String) {
            ioScope.launch {
                try {
                    if (!streamUrl.startsWith("https://")) throw SecurityException("HTTPS required")
                    val conn = (URL(streamUrl).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 7000
                        readTimeout = 7000
                        setRequestProperty("Icy-MetaData", "1")
                        setRequestProperty("User-Agent", "MORNDEL/36.4.0")
                    }
                    val title = conn.getHeaderField("icy-name") ?: ""
                    conn.disconnect()
                    evalJs("window.__morndelNativeIcyCb && window.__morndelNativeIcyCb(${JSONObject.quote(cbId)}, ${JSONObject.quote(title)});")
                } catch (_: Exception) {
                    evalJs("window.__morndelNativeIcyCb && window.__morndelNativeIcyCb(${JSONObject.quote(cbId)}, '');")
                }
            }
        }
    }
}
