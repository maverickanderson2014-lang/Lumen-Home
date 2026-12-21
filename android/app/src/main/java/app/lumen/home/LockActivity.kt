package app.lumen.home

import android.app.Activity
import android.app.KeyguardManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.ValueCallback
import android.webkit.WebView

class LockActivity : Activity(), Web.FilePicker {

    private lateinit var wv: WebView
    private lateinit var bridge: Bridge
    override var fileCallback: ValueCallback<Array<Uri>>? = null
    private val notifL: () -> Unit = { bridge.js("notifs", "0") }
    private val mediaL: () -> Unit = { bridge.js("media", "0") }
    private var unlocking = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(false)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
        }
        Bars.edgeToEdge(this)
        wv = WebView(this)
        setContentView(wv)
        bridge = Bridge(this, wv)
        Bars.listenInsets(this, wv, bridge)
        Web.setup(this, wv, bridge, "index.html#lock")
        Bars.hideStatus(this, wv, nav = true)
        NotifService.listeners.add(notifL)
        NotifService.mediaListeners.add(mediaL)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        unlocking = false
        bridge.js("lock", "0")
    }

    override fun onResume() {
        super.onResume()
        Bars.hideStatus(this, wv, nav = true)
        bridge.js("resume", "0")
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) Bars.hideStatus(this, wv, nav = true)
    }

    fun unlock(after: (() -> Unit)?) {
        if (unlocking) return
        unlocking = true
        val km = getSystemService(KeyguardManager::class.java)
        if (km != null && km.isKeyguardLocked) {
            km.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
                override fun onDismissSucceeded() { done(after) }
                override fun onDismissCancelled() { unlocking = false; bridge.js("relock", "0") }
                override fun onDismissError() { done(after) }
            })
        } else {
            done(after)
        }
    }

    private fun done(after: (() -> Unit)?) {
        try { after?.invoke() } catch (_: Exception) {}
        finish()
        @Suppress("DEPRECATION")
        overridePendingTransition(0, android.R.anim.fade_out)
        unlocking = false
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Like a real lock screen, back does nothing here.
    }

    override fun onDestroy() {
        NotifService.listeners.remove(notifL)
        NotifService.mediaListeners.remove(mediaL)
        bridge.release()
        try { wv.destroy() } catch (_: Exception) {}
        super.onDestroy()
    }
}
