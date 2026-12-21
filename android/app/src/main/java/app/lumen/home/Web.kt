package app.lumen.home

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

object Web {
    const val HOST = "appassets.androidplatform.net"
    const val PICK_REQ = 7

    interface FilePicker {
        var fileCallback: ValueCallback<Array<Uri>>?
    }

    @SuppressLint("SetJavaScriptEnabled")
    fun setup(act: Activity, wv: WebView, bridge: Bridge, page: String) {
        val loader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(act))
            .addPathHandler("/icon/", IconHandler(act.applicationContext))
            .addPathHandler("/media/", MediaArtHandler())
            .build()

        val s = wv.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.textZoom = 100
        s.mediaPlaybackRequiresUserGesture = true
        s.setSupportZoom(false)
        s.builtInZoomControls = false
        s.displayZoomControls = false
        try { s.offscreenPreRaster = true } catch (_: Throwable) {}

        wv.setBackgroundColor(Color.BLACK)
        wv.isVerticalScrollBarEnabled = false
        wv.isHorizontalScrollBarEnabled = false
        wv.overScrollMode = View.OVER_SCROLL_NEVER
        wv.isHapticFeedbackEnabled = true
        wv.isLongClickable = false
        wv.setOnLongClickListener { true }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return loader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host == HOST) return false
                try {
                    act.startActivity(Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {}
                return true
            }
        }

        wv.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                val picker = act as? FilePicker ?: return false
                picker.fileCallback?.onReceiveValue(null)
                picker.fileCallback = filePathCallback
                return try {
                    val i = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    act.startActivityForResult(i, PICK_REQ)
                    true
                } catch (e: Exception) {
                    picker.fileCallback = null
                    false
                }
            }
        }

        wv.addJavascriptInterface(bridge, "Native")
        wv.loadUrl("https://$HOST/assets/web/$page")
    }
}
