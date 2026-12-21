package app.lumen.home

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : Activity(), Web.FilePicker {

    private lateinit var wv: WebView
    private lateinit var bridge: Bridge
    override var fileCallback: ValueCallback<Array<Uri>>? = null

    private val pkgRx = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { bridge.js("apps", "0") }
    }
    private val sysRx = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { bridge.js("status", "0") }
    }
    private val notifL: () -> Unit = { bridge.js("notifs", "0") }
    private val mediaL: () -> Unit = { bridge.js("media", "0") }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Bars.edgeToEdge(this)

        wv = WebView(this)
        setContentView(wv)
        bridge = Bridge(this, wv)
        Bars.listenInsets(this, wv, bridge)
        Web.setup(this, wv, bridge, "index.html")
        Bars.hideStatus(this, wv)

        val pf = IntentFilter().apply {
            addAction(Intent.ACTION_PACKAGE_ADDED)
            addAction(Intent.ACTION_PACKAGE_REMOVED)
            addAction(Intent.ACTION_PACKAGE_CHANGED)
            addAction(Intent.ACTION_PACKAGE_REPLACED)
            addDataScheme("package")
        }
        ContextCompat.registerReceiver(this, pkgRx, pf, ContextCompat.RECEIVER_EXPORTED)
        val sf = IntentFilter().apply {
            addAction(Intent.ACTION_BATTERY_CHANGED)
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
            addAction(Intent.ACTION_AIRPLANE_MODE_CHANGED)
            addAction("android.media.VOLUME_CHANGED_ACTION")
            addAction(Intent.ACTION_TIME_TICK)
        }
        ContextCompat.registerReceiver(this, sysRx, sf, ContextCompat.RECEIVER_EXPORTED)

        NotifService.listeners.add(notifL)
        NotifService.mediaListeners.add(mediaL)

        if (getSharedPreferences("lumen", Context.MODE_PRIVATE).getBoolean("lockLook", false)) {
            LockLookService.start(this)
        }
    }

    fun setNavLight(light: Boolean) {
        WindowInsetsControllerCompat(window, wv).isAppearanceLightNavigationBars = light
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_HOME)) {
            bridge.js("home", "0")
        }
    }

    override fun onResume() {
        super.onResume()
        Bars.hideStatus(this, wv)
        bridge.js("resume", "0")
    }

    override fun onPause() {
        bridge.js("pause", "0")
        super.onPause()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) Bars.hideStatus(this, wv)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        bridge.js("back", "0")
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        bridge.js("status", "0")
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == Web.PICK_REQ) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        bridge.js("perm", "0")
    }

    override fun onDestroy() {
        try { unregisterReceiver(pkgRx) } catch (_: Exception) {}
        try { unregisterReceiver(sysRx) } catch (_: Exception) {}
        NotifService.listeners.remove(notifL)
        NotifService.mediaListeners.remove(mediaL)
        bridge.release()
        try { wv.destroy() } catch (_: Exception) {}
        super.onDestroy()
    }
}

object Bars {
    fun edgeToEdge(a: Activity) {
        WindowCompat.setDecorFitsSystemWindows(a.window, false)
        if (Build.VERSION.SDK_INT >= 28) {
            a.window.attributes = a.window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        if (Build.VERSION.SDK_INT >= 29) {
            a.window.isNavigationBarContrastEnforced = false
            a.window.isStatusBarContrastEnforced = false
        }
    }

    fun hideStatus(a: Activity, v: android.view.View, nav: Boolean = false) {
        val c = WindowInsetsControllerCompat(a.window, v)
        c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        c.hide(WindowInsetsCompat.Type.statusBars())
        if (nav) c.hide(WindowInsetsCompat.Type.navigationBars())
        c.isAppearanceLightStatusBars = false
    }

    fun listenInsets(a: Activity, wv: WebView, bridge: Bridge) {
        ViewCompat.setOnApplyWindowInsetsListener(wv) { _, ins ->
            val d = a.resources.displayMetrics.density
            val top = ins.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars()).top
            val cut = ins.getInsets(WindowInsetsCompat.Type.displayCutout()).top
            val nav = ins.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars()).bottom
            val kb = ins.getInsets(WindowInsetsCompat.Type.ime()).bottom
            val json = "{\"top\":${maxOf(top, cut) / d},\"bottom\":${nav / d},\"kb\":${kb / d}}"
            bridge.insetsJson = json
            bridge.js("insets", json)
            ins
        }
    }
}
