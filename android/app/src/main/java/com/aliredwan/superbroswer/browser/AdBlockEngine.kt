package com.aliredwan.superbroswer.browser

import android.net.Uri
import java.util.concurrent.atomic.AtomicInteger

/**
 * Lightweight domain & tracker blocker for Android WebView shouldInterceptRequest().
 * Blocks common ad networks, analytics beacons, and third-party tracking scripts with O(1) lookup.
 */
object AdBlockEngine {

    @Volatile
    var enabled: Boolean = true

    private val totalBlocked = AtomicInteger(0)

    private val blockedDomains: Set<String> = hashSetOf(
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "adservice.google.com",
        "pagead2.googlesyndication.com",
        "google-analytics.com",
        "googletagmanager.com",
        "googletagservices.com",
        "adnxs.com",
        "adsrvr.org",
        "adform.net",
        "adroll.com",
        "amazon-adsystem.com",
        "taboola.com",
        "outbrain.com",
        "criteo.com",
        "criteo.net",
        "pubmatic.com",
        "rubiconproject.com",
        "openx.net",
        "casalemedia.com",
        "moatads.com",
        "scorecardresearch.com",
        "quantserve.com",
        "hotjar.com",
        "mixpanel.com",
        "segment.io",
        "amplitude.com",
        "connect.facebook.net",
        "an.facebook.com",
        "ads.twitter.com",
        "analytics.twitter.com",
        "analytics.tiktok.com",
        "ads.tiktok.com",
        "unityads.unity3d.com",
        "applovin.com",
        "vungle.com",
        "inmobi.com",
        "chartboost.com",
        "popads.net",
        "popcash.net",
        "propellerads.com",
        "revcontent.com",
        "mgid.com",
        "zedo.com",
        "bidswitch.net",
        "spotxchange.com",
        "smartadserver.com",
        "sharethrough.com",
        "yieldmo.com",
        "triplelift.com"
    )

    fun shouldBlock(uri: Uri?): Boolean {
        if (!enabled || uri == null) return false
        val host = uri.host?.lowercase() ?: return false
        if (matchesDomain(host)) {
            totalBlocked.incrementAndGet()
            return true
        }
        return false
    }

    fun getBlockedCount(): Int = totalBlocked.get()

    private fun matchesDomain(host: String): Boolean {
        if (blockedDomains.contains(host)) return true
        var idx = host.indexOf('.')
        while (idx != -1) {
            val parent = host.substring(idx + 1)
            if (blockedDomains.contains(parent)) return true
            idx = host.indexOf('.', idx + 1)
        }
        return false
    }
}
