package com.aliredwan.superbroswer.downloader

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.webkit.MimeTypeMap
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.File

@CapacitorPlugin(
    name = "TurboDownloader",
    permissions = [
        Permission(
            alias = "notifications",
            strings = [Manifest.permission.POST_NOTIFICATIONS]
        )
    ]
)
class TurboDownloaderPlugin : Plugin(), TurboDownloadEngine.Listener {

    private lateinit var engine: TurboDownloadEngine

    override fun load() {
        super.load()
        engine = TurboDownloadEngine.getInstance(context)
        engine.addListener(this)
    }

    override fun handleOnDestroy() {
        engine.removeListener(this)
        super.handleOnDestroy()
    }

    @PluginMethod
    fun startDownload(call: PluginCall) {
        val url = call.getString("url")?.trim()
        if (url.isNullOrEmpty()) {
            call.reject("URL is required")
            return
        }
        val fileName = call.getString("fileName")
        val threadCount = call.getInt("threadCount") ?: engine.defaultThreadCount
        val speedLimitKbps = call.getInt("speedLimitKbps") ?: engine.globalSpeedLimitKbps

        val record = engine.startDownload(
            url = url,
            requestedFileName = fileName,
            requestedThreads = threadCount,
            requestedSpeedLimitKbps = speedLimitKbps
        )

        val serviceIntent = Intent(context, TurboDownloadService::class.java)
        TurboDownloadService.startServiceIntent(context, serviceIntent)

        val ret = JSObject()
        ret.put("download", record.toJSObject())
        call.resolve(ret)
    }

    @PluginMethod
    fun pauseDownload(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("Download id is required")
            return
        }
        engine.pauseDownload(id)
        call.resolve()
    }

    @PluginMethod
    fun resumeDownload(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("Download id is required")
            return
        }
        engine.resumeDownload(id)
        val serviceIntent = Intent(context, TurboDownloadService::class.java)
        TurboDownloadService.startServiceIntent(context, serviceIntent)
        call.resolve()
    }

    @PluginMethod
    fun cancelDownload(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("Download id is required")
            return
        }
        val deleteFile = call.getBoolean("deleteFile", true) ?: true
        engine.cancelDownload(id, deleteFile)
        call.resolve()
    }

    @PluginMethod
    fun listDownloads(call: PluginCall) {
        val arr = JSArray()
        engine.getAllDownloads().forEach { arr.put(it.toJSObject()) }
        val ret = JSObject()
        ret.put("downloads", arr)
        call.resolve(ret)
    }

    @PluginMethod
    fun setGlobalSettings(call: PluginCall) {
        val defaultThreads = call.getInt("defaultThreads", 12) ?: 12
        val speedLimitKbps = call.getInt("speedLimitKbps", 0) ?: 0
        val autoRetry = call.getBoolean("autoRetry", true) ?: true
        engine.updateGlobalSettings(defaultThreads, speedLimitKbps, autoRetry)
        call.resolve()
    }

    @PluginMethod
    fun requestNotificationPermission(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            call.resolve(JSObject().put("granted", true))
            return
        }
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) {
            call.resolve(JSObject().put("granted", true))
        } else {
            requestPermissionForAlias("notifications", call, "notificationPermissionCallback")
        }
    }

    @PermissionCallback
    private fun notificationPermissionCallback(call: PluginCall) {
        val granted = getPermissionState("notifications") == PermissionState.GRANTED
        call.resolve(JSObject().put("granted", granted))
    }

    @PluginMethod
    fun openDownloadedFile(call: PluginCall) {
        val id = call.getString("id") ?: run {
            call.reject("Download id is required")
            return
        }
        val record = engine.getDownload(id) ?: run {
            call.reject("Download not found")
            return
        }
        val pathOrUri = record.publicUri ?: record.tempFilePath
        try {
            val uri: Uri = if (pathOrUri.startsWith("content://")) {
                Uri.parse(pathOrUri)
            } else {
                FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    File(pathOrUri)
                )
            }
            val ext = record.fileName.substringAfterLast('.', "").lowercase()
            val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "*/*"
            val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, mime)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(viewIntent)
            call.resolve()
        } catch (e: Exception) {
            call.reject("Unable to open file: ${e.message}")
        }
    }

    override fun onProgressSnapshot(downloads: List<DownloadRecord>) {
        val arr = JSArray()
        downloads.forEach { arr.put(it.toJSObject()) }
        val payload = JSObject()
        payload.put("downloads", arr)
        notifyListeners("downloadProgress", payload)
    }

    override fun onStateChanged(download: DownloadRecord) {
        val payload = JSObject()
        payload.put("download", download.toJSObject())
        notifyListeners("downloadStateChanged", payload)
    }
}
