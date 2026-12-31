package com.aliredwan.superbroswer

import android.os.Bundle
import com.aliredwan.superbroswer.browser.NativeBrowserPlugin
import com.aliredwan.superbroswer.downloader.TurboDownloaderPlugin
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(TurboDownloaderPlugin::class.java)
        registerPlugin(NativeBrowserPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
