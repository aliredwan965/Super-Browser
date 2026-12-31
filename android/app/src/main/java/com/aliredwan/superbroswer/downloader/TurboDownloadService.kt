package com.aliredwan.superbroswer.downloader

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.aliredwan.superbroswer.MainActivity
import java.util.Locale

/**
 * Android ForegroundService (dataSync type) running TurboDownloadEngine in the background
 * with persistent live progress, speed (MB/s), thread count, and Pause/Resume/Cancel controls.
 */
class TurboDownloadService : Service(), TurboDownloadEngine.Listener {

    companion object {
        const val CHANNEL_ID = "super_broswer_turbo_downloads"
        const val NOTIFICATION_ID = 96501

        const val ACTION_START = "com.aliredwan.superbroswer.action.START_DOWNLOAD"
        const val ACTION_PAUSE = "com.aliredwan.superbroswer.action.PAUSE_DOWNLOAD"
        const val ACTION_RESUME = "com.aliredwan.superbroswer.action.RESUME_DOWNLOAD"
        const val ACTION_CANCEL = "com.aliredwan.superbroswer.action.CANCEL_DOWNLOAD"

        const val EXTRA_DOWNLOAD_ID = "download_id"
        const val EXTRA_URL = "url"
        const val EXTRA_FILE_NAME = "file_name"
        const val EXTRA_THREADS = "threads"
        const val EXTRA_SPEED_LIMIT = "speed_limit"

        fun startServiceIntent(context: Context, intent: Intent) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }
    }

    private lateinit var engine: TurboDownloadEngine
    private lateinit var notificationManager: NotificationManager

    override fun onCreate() {
        super.onCreate()
        engine = TurboDownloadEngine.getInstance(applicationContext)
        notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        createNotificationChannel()
        engine.addListener(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        promoteToForeground(buildNotification(engine.getAllDownloads()))

        when (intent?.action) {
            ACTION_START -> {
                val url = intent.getStringExtra(EXTRA_URL)
                if (!url.isNullOrBlank()) {
                    val fileName = intent.getStringExtra(EXTRA_FILE_NAME)
                    val threads = intent.getIntExtra(EXTRA_THREADS, engine.defaultThreadCount)
                    val limit = intent.getIntExtra(EXTRA_SPEED_LIMIT, engine.globalSpeedLimitKbps)
                    engine.startDownload(url, fileName, threads, limit)
                }
            }
            ACTION_PAUSE -> {
                val id = intent.getStringExtra(EXTRA_DOWNLOAD_ID)
                if (!id.isNullOrBlank()) engine.pauseDownload(id)
            }
            ACTION_RESUME -> {
                val id = intent.getStringExtra(EXTRA_DOWNLOAD_ID)
                if (!id.isNullOrBlank()) engine.resumeDownload(id)
            }
            ACTION_CANCEL -> {
                val id = intent.getStringExtra(EXTRA_DOWNLOAD_ID)
                if (!id.isNullOrBlank()) engine.cancelDownload(id, true)
            }
        }

        if (!engine.hasActiveDownloads()) {
            stopForegroundSafely()
        }

        return START_STICKY
    }

    override fun onDestroy() {
        engine.removeListener(this)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onProgressSnapshot(downloads: List<DownloadRecord>) {
        val active = downloads.filter { it.status == "downloading" || it.status == "queued" }
        if (active.isEmpty()) {
            stopForegroundSafely()
            return
        }
        notificationManager.notify(NOTIFICATION_ID, buildNotification(downloads))
    }

    override fun onStateChanged(download: DownloadRecord) {
        if (!engine.hasActiveDownloads()) {
            stopForegroundSafely()
        } else {
            notificationManager.notify(NOTIFICATION_ID, buildNotification(engine.getAllDownloads()))
        }
    }

    private fun promoteToForeground(notification: Notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun stopForegroundSafely() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Super Broswer Turbo Downloads",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Live progress for multi-threaded background downloads"
                setShowBadge(false)
            }
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(downloads: List<DownloadRecord>): Notification {
        val active = downloads.filter { it.status == "downloading" || it.status == "queued" }
        val primary = active.firstOrNull()

        val openAppIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openAppIntent)
            .setPriority(NotificationCompat.PRIORITY_LOW)

        if (primary == null) {
            return builder
                .setContentTitle("Super Broswer")
                .setContentText("تجهيز محرك التنزيل السريع...")
                .setProgress(100, 0, true)
                .build()
        }

        val totalSpeed = active.sumOf { it.speedBytesPerSec }
        val speedText = formatSpeed(totalSpeed)
        val pct = if (primary.totalBytes > 0L) {
            ((primary.downloadedBytes * 100L) / primary.totalBytes).toInt().coerceIn(0, 100)
        } else {
            0
        }

        val pauseIntent = PendingIntent.getService(
            this,
            101,
            Intent(this, TurboDownloadService::class.java).apply {
                action = ACTION_PAUSE
                putExtra(EXTRA_DOWNLOAD_ID, primary.id)
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val cancelIntent = PendingIntent.getService(
            this,
            102,
            Intent(this, TurboDownloadService::class.java).apply {
                action = ACTION_CANCEL
                putExtra(EXTRA_DOWNLOAD_ID, primary.id)
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = if (active.size > 1) {
            "${primary.fileName} (+${active.size - 1})"
        } else {
            primary.fileName
        }

        val subtitle = "$pct% · $speedText · ${primary.activeThreads.coerceAtLeast(1)}T"

        return builder
            .setContentTitle(title)
            .setContentText(subtitle)
            .setProgress(100, pct, primary.totalBytes <= 0L)
            .addAction(android.R.drawable.ic_media_pause, "إيقاف مؤقت", pauseIntent)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "إلغاء", cancelIntent)
            .build()
    }

    private fun formatSpeed(bytesPerSec: Long): String {
        return if (bytesPerSec >= 1024L * 1024L) {
            String.format(Locale.US, "%.2f MB/s", bytesPerSec / (1024.0 * 1024.0))
        } else {
            String.format(Locale.US, "%.1f KB/s", bytesPerSec / 1024.0)
        }
    }
}
