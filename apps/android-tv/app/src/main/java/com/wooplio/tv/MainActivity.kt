package com.wooplio.tv

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Keep Living-Room Smart TV awake during game night
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        enableFullscreenImmersive()

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#110F0E"))
            isFocusable = true
            isFocusableInTouchMode = true
            setLayerType(View.LAYER_TYPE_HARDWARE, null)

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                // Allow Wooplio Splash Screen animated logo intro sound to autoplay on Smart TVs
                mediaPlaybackRequiresUserGesture = false
                useWideViewPort = true
                loadWithOverviewMode = true
                cacheMode = WebSettings.LOAD_DEFAULT
                userAgentString = "$userAgentString WooplioTV/${BuildConfig.STORE_TARGET}"
            }

            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val host = request?.url?.host?.lowercase() ?: return false
                    return !(host == "wooplio.com" ||
                        host == "www.wooplio.com" ||
                        host == "wooplio.app" ||
                        host == "www.wooplio.app" ||
                        host == "wooplio-tv.cloud.run" ||
                        host.endsWith(".google.com") ||
                        host.endsWith(".firebaseapp.com"))
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    if (request?.isForMainFrame == true) {
                        val retryHtml = """
                            <html><body style="margin:0;background:#110F0E;color:#E7E1DF;font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;text-align:center;">
                              <h1 style="color:#DED2C8;margin-bottom:8px;">Wooplio TV</h1>
                              <p style="color:#CBC5C3;max-width:460px;">Waiting for internet connection to reach wooplio.com...</p>
                              <button onclick="location.href='${BuildConfig.WOOPLIO_TV_URL}'" style="margin-top:16px;padding:14px 28px;border-radius:12px;border:none;background:#DED2C8;color:#201B14;font-size:18px;font-weight:700;">Retry Connection</button>
                            </body></html>
                        """.trimIndent()
                        view?.loadDataWithBaseURL(null, retryHtml, "text/html", "UTF-8", null)
                    }
                }
            }
        }

        setContentView(webView)
        webView.loadUrl(BuildConfig.WOOPLIO_TV_URL)
        webView.requestFocus()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) {
            val jsKey = when (event.keyCode) {
                KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"
                KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown"
                KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
                KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
                KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER -> "Enter"
                KeyEvent.KEYCODE_BACK -> "Escape"
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> " "
                else -> null
            }

            if (jsKey != null) {
                // Forward TV Remote Back as Escape so modals & active game stages return cleanly to Lobby
                if (event.keyCode == KeyEvent.KEYCODE_BACK) {
                    dispatchJsKey("Escape")
                    return true
                }
                if (event.keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) {
                    dispatchJsKey(" ")
                    return true
                }
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun dispatchJsKey(key: String) {
        val escaped = key.replace("\\", "\\\\").replace("'", "\\'")
        val script = """
            (function() {
              var ev = new KeyboardEvent('keydown', { key: '$escaped', bubbles: true, cancelable: true });
              (document.activeElement || window).dispatchEvent(ev);
            })();
        """.trimIndent()
        webView.evaluateJavascript(script, null)
    }

    private fun enableFullscreenImmersive() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
