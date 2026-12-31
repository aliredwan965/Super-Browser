package com.aliredwan.superbroswer.browser

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.ByteArrayInputStream
import java.util.concurrent.ConcurrentHashMap

/**
 * Manages real native Android WebView instances per tab layered seamlessly below the
 * React Chrome Omnibox:
 * - True multi-tab WebView management
 * - Tab Sleeping (freezes WebView Bundle state, detaches & destroys WebView to free RAM)
 * - Built-in Ad & Tracker Blocker in shouldInterceptRequest()
 * - Download interception forwarding links straight to TurboDownloader
 * - Desktop Site user-agent toggle & per-profile cookie isolation clearing
 */
@CapacitorPlugin(name = "NativeBrowser")
class NativeBrowserPlugin : Plugin() {

    private data class TabEntry(
        val tabId: String,
        val profileId: String,
        var webView: WebView? = null,
        var savedState: Bundle? = null,
        var lastUrl: String = "",
        var desktopMode: Boolean = false
    )

    private val tabs = ConcurrentHashMap<String, TabEntry>()
    private var container: FrameLayout? = null
    private var activeTabId: String? = null
    private var isContainerVisible: Boolean = false
    private var topInsetDp: Int = 58
    private var bottomInsetDp: Int = 0

    private val mobileUserAgent =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 SuperBroswer/1.0"
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 SuperBroswer/1.0"

    override fun load() {
        super.load()
        activity.runOnUiThread {
            ensureContainer()
        }
    }

    override fun handleOnDestroy() {
        activity.runOnUiThread {
            tabs.values.forEach { entry ->
                entry.webView?.let { wv ->
                    container?.removeView(wv)
                    wv.destroy()
                }
            }
            tabs.clear()
        }
        super.handleOnDestroy()
    }

    private fun ensureContainer(): FrameLayout {
        container?.let { return it }
        val frame = FrameLayout(context).apply {
            setBackgroundColor(Color.parseColor("#121417"))
            visibility = View.GONE
        }
        val params = FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        )
        applyInsetsToLayoutParams(params)
        val rootView = activity.findViewById<ViewGroup>(android.R.id.content)
        rootView.addView(frame, params)
        container = frame
        return frame
    }

    private fun applyInsetsToLayoutParams(params: FrameLayout.LayoutParams) {
        val density = context.resources.displayMetrics.density
        params.topMargin = (topInsetDp * density).toInt()
        params.bottomMargin = (bottomInsetDp * density).toInt()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createConfiguredWebView(tabId: String, profileId: String, desktopMode: Boolean): WebView {
        val webView = WebView(activity).apply {
            setBackgroundColor(Color.parseColor("#121417"))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.setSupportZoom(true)
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.mediaPlaybackRequiresUserGesture = false
        settings.userAgentString = if (desktopMode) desktopUserAgent else mobileUserAgent

        // Isolated profile disables third-party cookies for tighter containment
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, profileId != "isolated")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val uri = request?.url
                if (AdBlockEngine.shouldBlock(uri)) {
                    val data = JSObject().apply {
                        put("tabId", tabId)
                        put("host", uri?.host ?: "")
                        put("totalBlocked", AdBlockEngine.getBlockedCount())
                    }
                    notifyListeners("adBlocked", data)
                    return WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        ByteArrayInputStream(ByteArray(0))
                    )
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                val resolvedUrl = url ?: return
                tabs[tabId]?.lastUrl = resolvedUrl
                val payload = JSObject().apply {
                    put("tabId", tabId)
                    put("url", resolvedUrl)
                }
                notifyListeners("pageStarted", payload)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                val resolvedUrl = url ?: view?.url ?: ""
                tabs[tabId]?.lastUrl = resolvedUrl
                val payload = JSObject().apply {
                    put("tabId", tabId)
                    put("url", resolvedUrl)
                    put("title", view?.title ?: "")
                    put("canGoBack", view?.canGoBack() ?: false)
                    put("canGoForward", view?.canGoForward() ?: false)
                }
                notifyListeners("pageFinished", payload)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                super.onProgressChanged(view, newProgress)
                val payload = JSObject().apply {
                    put("tabId", tabId)
                    put("progress", newProgress)
                }
                notifyListeners("progressChanged", payload)
            }

            override fun onReceivedTitle(view: WebView?, title: String?) {
                super.onReceivedTitle(view, title)
                val payload = JSObject().apply {
                    put("tabId", tabId)
                    put("title", title ?: "")
                }
                notifyListeners("titleChanged", payload)
            }
        }

        // Route file downloads automatically to TurboDownloader
        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            val guessedName = URLUtil.guessFileName(url, contentDisposition, mimeType)
            val payload = JSObject().apply {
                put("url", url)
                put("fileName", guessedName)
                put("mimeType", mimeType ?: "")
            }
            notifyListeners("downloadIntercepted", payload)
        }

        return webView
    }

    private fun activateTabUi(tabId: String) {
        val frame = ensureContainer()
        activeTabId = tabId
        tabs.forEach { (id, entry) ->
            entry.webView?.visibility = if (id == tabId) View.VISIBLE else View.GONE
        }
        frame.visibility = if (isContainerVisible) View.VISIBLE else View.GONE
    }

    @PluginMethod
    fun openTab(call: PluginCall) {
        val tabId = call.getString("tabId") ?: return call.reject("tabId required")
        val url = call.getString("url") ?: return call.reject("url required")
        val profileId = call.getString("profileId") ?: "default"
        val desktopMode = call.getBoolean("desktopMode", false) ?: false

        activity.runOnUiThread {
            val frame = ensureContainer()
            val existing = tabs[tabId]
            val entry = existing ?: TabEntry(
                tabId = tabId,
                profileId = profileId,
                lastUrl = url,
                desktopMode = desktopMode
            ).also { tabs[tabId] = it }

            entry.desktopMode = desktopMode
            if (entry.webView == null) {
                val wv = createConfiguredWebView(tabId, entry.profileId, entry.desktopMode)
                entry.webView = wv
                frame.addView(wv)
                val saved = entry.savedState
                if (saved != null) {
                    wv.restoreState(saved)
                    entry.savedState = null
                } else {
                    wv.loadUrl(url)
                }
            } else if (entry.lastUrl != url && url.isNotBlank()) {
                entry.webView?.loadUrl(url)
            }
            entry.lastUrl = url
            activateTabUi(tabId)
            call.resolve()
        }
    }

    @PluginMethod
    fun switchTab(call: PluginCall) {
        val tabId = call.getString("tabId") ?: return call.reject("tabId required")
        activity.runOnUiThread {
            val entry = tabs[tabId]
            if (entry != null && entry.webView == null && entry.lastUrl.isNotBlank()) {
                val frame = ensureContainer()
                val wv = createConfiguredWebView(tabId, entry.profileId, entry.desktopMode)
                entry.webView = wv
                frame.addView(wv)
                val saved = entry.savedState
                if (saved != null) {
                    wv.restoreState(saved)
                    entry.savedState = null
                } else {
                    wv.loadUrl(entry.lastUrl)
                }
            }
            activateTabUi(tabId)
            call.resolve()
        }
    }

    @PluginMethod
    fun navigate(call: PluginCall) {
        val tabId = call.getString("tabId") ?: return call.reject("tabId required")
        val url = call.getString("url") ?: return call.reject("url required")
        activity.runOnUiThread {
            val entry = tabs[tabId]
            if (entry?.webView != null) {
                entry.lastUrl = url
                entry.webView?.loadUrl(url)
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun goBack(call: PluginCall) {
        val tabId = call.getString("tabId") ?: activeTabId
        activity.runOnUiThread {
            val wv = tabId?.let { tabs[it]?.webView }
            val navigated = if (wv != null && wv.canGoBack()) {
                wv.goBack()
                true
            } else {
                false
            }
            call.resolve(JSObject().put("navigated", navigated))
        }
    }

    @PluginMethod
    fun goForward(call: PluginCall) {
        val tabId = call.getString("tabId") ?: activeTabId
        activity.runOnUiThread {
            val wv = tabId?.let { tabs[it]?.webView }
            val navigated = if (wv != null && wv.canGoForward()) {
                wv.goForward()
                true
            } else {
                false
            }
            call.resolve(JSObject().put("navigated", navigated))
        }
    }

    @PluginMethod
    fun reload(call: PluginCall) {
        val tabId = call.getString("tabId") ?: activeTabId
        activity.runOnUiThread {
            tabId?.let { tabs[it]?.webView?.reload() }
            call.resolve()
        }
    }

    @PluginMethod
    fun stopLoading(call: PluginCall) {
        val tabId = call.getString("tabId") ?: activeTabId
        activity.runOnUiThread {
            tabId?.let { tabs[it]?.webView?.stopLoading() }
            call.resolve()
        }
    }

    /**
     * Tab Sleeping: persists WebView back/forward state into a Bundle, pauses and destroys
     * the WebView instance to immediately reclaim RAM on background tabs.
     */
    @PluginMethod
    fun sleepTab(call: PluginCall) {
        val tabId = call.getString("tabId") ?: return call.reject("tabId required")
        activity.runOnUiThread {
            val entry = tabs[tabId]
            val wv = entry?.webView
            if (entry != null && wv != null) {
                val bundle = Bundle()
                wv.saveState(bundle)
                entry.savedState = bundle
                entry.lastUrl = wv.url ?: entry.lastUrl
                wv.onPause()
                container?.removeView(wv)
                wv.destroy()
                entry.webView = null
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun closeTab(call: PluginCall) {
        val tabId = call.getString("tabId") ?: return call.reject("tabId required")
        activity.runOnUiThread {
            val entry = tabs.remove(tabId)
            entry?.webView?.let { wv ->
                wv.onPause()
                container?.removeView(wv)
                wv.destroy()
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun setAdBlockEnabled(call: PluginCall) {
        AdBlockEngine.enabled = call.getBoolean("enabled", true) ?: true
        call.resolve()
    }

    @PluginMethod
    fun setDesktopMode(call: PluginCall) {
        val tabId = call.getString("tabId") ?: activeTabId
        val enabled = call.getBoolean("enabled", false) ?: false
        activity.runOnUiThread {
            val entry = tabId?.let { tabs[it] }
            if (entry != null) {
                entry.desktopMode = enabled
                entry.webView?.let { wv ->
                    wv.settings.userAgentString = if (enabled) desktopUserAgent else mobileUserAgent
                    wv.reload()
                }
            }
            call.resolve()
        }
    }

    @PluginMethod
    fun setViewportInsets(call: PluginCall) {
        topInsetDp = call.getInt("topPx", topInsetDp) ?: topInsetDp
        bottomInsetDp = call.getInt("bottomPx", bottomInsetDp) ?: bottomInsetDp
        activity.runOnUiThread {
            val frame = ensureContainer()
            val params = frame.layoutParams as? FrameLayout.LayoutParams ?: return@runOnUiThread
            applyInsetsToLayoutParams(params)
            frame.layoutParams = params
            frame.requestLayout()
            call.resolve()
        }
    }

    @PluginMethod
    fun setVisible(call: PluginCall) {
        val visible = call.getBoolean("visible", false) ?: false
        isContainerVisible = visible
        activity.runOnUiThread {
            val frame = ensureContainer()
            frame.visibility = if (visible && activeTabId != null) View.VISIBLE else View.GONE
            call.resolve()
        }
    }

    @PluginMethod
    fun clearProfileData(call: PluginCall) {
        val profileId = call.getString("profileId") ?: "default"
        activity.runOnUiThread {
            tabs.values.filter { it.profileId == profileId }.forEach { entry ->
                entry.webView?.clearCache(true)
                entry.webView?.clearHistory()
                entry.webView?.clearFormData()
            }
            CookieManager.getInstance().removeAllCookies(null)
            CookieManager.getInstance().flush()
            WebStorage.getInstance().deleteAllData()
            call.resolve()
        }
    }
}
