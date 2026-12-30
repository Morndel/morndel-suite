package uk.morndel.core
import android.annotation.SuppressLint; import android.graphics.Color; import android.os.Bundle; import android.view.View
import android.webkit.JavascriptInterface; import android.webkit.WebResourceRequest; import android.webkit.WebResourceResponse; import android.webkit.WebView; import android.webkit.WebViewClient
import android.widget.LinearLayout; import androidx.activity.OnBackPressedCallback; import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat; import androidx.core.view.WindowCompat; import androidx.core.view.WindowInsetsCompat; import androidx.webkit.WebViewAssetLoader
abstract class MainActivityBase : AppCompatActivity() {
    protected lateinit var webView: WebView
    private lateinit var topBarSpacer: View; private lateinit var bottomBarSpacer: View
    private lateinit var leftEdgeSpacer: View; private lateinit var rightEdgeSpacer: View
    abstract fun getFlavorName(): String
    open fun isProUnlockedNative(): Boolean = false
    open fun onStopActiveAlarmRequested() {}
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val rootCol = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; clipChildren = true; clipToPadding = true; setBackgroundColor(Color.parseColor("#03060f")) }
        topBarSpacer = View(this).apply { layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dimenPx("status_bar_height", 72)); setBackgroundColor(Color.parseColor("#03060f")) }
        bottomBarSpacer = View(this).apply { layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dimenPx("navigation_bar_height", 64)); setBackgroundColor(Color.parseColor("#03060f")) }
        leftEdgeSpacer = View(this).apply { layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT); setBackgroundColor(Color.parseColor("#03060f")) }
        rightEdgeSpacer = View(this).apply { layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT); setBackgroundColor(Color.parseColor("#03060f")) }
        webView = WebView(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f)
            settings.javaScriptEnabled = true; settings.domStorageEnabled = true; settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false; settings.allowFileAccess = false; settings.allowContentAccess = false
            addJavascriptInterface(MorndelCoreBridge(), "MorndelAndroid")
        }
        val midRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f); clipChildren = true; addView(leftEdgeSpacer); addView(webView); addView(rightEdgeSpacer) }
        rootCol.addView(topBarSpacer); rootCol.addView(midRow); rootCol.addView(bottomBarSpacer); setContentView(rootCol)
        ViewCompat.setOnApplyWindowInsetsListener(rootCol) { _, insets ->
            val mask = WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.tappableElement() or WindowInsetsCompat.Type.mandatorySystemGestures() or WindowInsetsCompat.Type.ime()
            val vis = insets.getInsets(mask); val stable = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            updateSpacer(topBarSpacer, height = maxOf(vis.top, stable.top)); updateSpacer(bottomBarSpacer, height = maxOf(vis.bottom, stable.bottom))
            updateSpacer(leftEdgeSpacer, width = maxOf(vis.left, stable.left)); updateSpacer(rightEdgeSpacer, width = maxOf(vis.right, stable.right))
            WindowInsetsCompat.CONSUMED
        }
        val assetLoader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        webView.webViewClient = object : WebViewClient() { override fun shouldInterceptRequest(v: WebView, req: WebResourceRequest): WebResourceResponse? = assetLoader.shouldInterceptRequest(req.url) }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() { if (webView.canGoBack()) webView.goBack() else moveTaskToBack(true) } })
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }
    private fun dimenPx(name: String, fallback: Int): Int { val id = resources.getIdentifier(name, "dimen", "android"); return if (id > 0) resources.getDimensionPixelSize(id) else fallback }
    private fun updateSpacer(v: View, width: Int? = null, height: Int? = null) { val lp = v.layoutParams; width?.let { lp.width = it }; height?.let { lp.height = it }; v.layoutParams = lp }
    inner class MorndelCoreBridge {
        @JavascriptInterface fun getBuildFlavor(): String = getFlavorName()
        @JavascriptInterface fun isProUnlocked(): Boolean = isProUnlockedNative()
        @JavascriptInterface fun stopNativeAlarm() { runOnUiThread { onStopActiveAlarmRequested() } }
    }
}
