package com.aliredwan.superbroswer.downloader

import android.content.ContentValues
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.RandomAccessFile
import java.net.URLDecoder
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicLong

/**
 * 1DM-style Turbo Multi-Threaded Download Engine:
 * - Splits supported servers into 8-16 parallel HTTP Range-request chunks.
 * - Persists every chunk's byte-range offset into SQLite so true Pause/Resume survives kills/drops.
 * - Dynamic token-bucket speed limiter shared across threads.
 * - Automatic retry with exponential backoff + ConnectivityManager auto-resume on reconnect.
 * - Scoped storage export to public Downloads/SuperBroswer folder via MediaStore.Downloads.
 */
class TurboDownloadEngine private constructor(private val appContext: Context) {

    interface Listener {
        fun onProgressSnapshot(downloads: List<DownloadRecord>)
        fun onStateChanged(download: DownloadRecord)
    }

    companion object {
        private const val CHUNK_BUFFER_SIZE = 32 * 1024
        private const val MIN_CHUNK_SIZE_BYTES = 256 * 1024L
        private const val MAX_RETRY_ATTEMPTS = 5

        @Volatile
        private var instance: TurboDownloadEngine? = null

        fun getInstance(context: Context): TurboDownloadEngine {
            return instance ?: synchronized(this) {
                instance ?: TurboDownloadEngine(context.applicationContext).also { instance = it }
            }
        }
    }

    private val db = DownloadDatabaseHelper(appContext)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(25, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .followRedirects(true)
        .followSslRedirects(true)
        .retryOnConnectionFailure(true)
        .build()

    private val downloadsMap = ConcurrentHashMap<String, DownloadRecord>()
    private val activeJobs = ConcurrentHashMap<String, Job>()
    private val listeners = ConcurrentHashMap.newKeySet<Listener>()
    private val pausedByUser = ConcurrentHashMap.newKeySet<String>()
    private val cancelledIds = ConcurrentHashMap.newKeySet<String>()

    @Volatile
    var defaultThreadCount: Int = 12

    @Volatile
    var globalSpeedLimitKbps: Int = 0

    @Volatile
    var autoRetryEnabled: Boolean = true

    private var telemetryJob: Job? = null

    init {
        hydrateFromDatabase()
        registerNetworkCallback()
    }

    private fun hydrateFromDatabase() {
        val persisted = db.getAllDownloads()
        for (record in persisted) {
            // If process was killed mid-download, recover cleanly in paused state ready for instant resume
            if (record.status == "downloading" || record.status == "queued") {
                record.status = "paused"
                record.speedBytesPerSec = 0L
                record.activeThreads = 0
                record.etaSeconds = 0L
                db.updateDownloadProgressAndStatus(record.id, record.downloadedBytes, "paused")
            }
            downloadsMap[record.id] = record
        }
    }

    private fun registerNetworkCallback() {
        try {
            val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return
            val request = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            cm.registerNetworkCallback(request, object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    if (!autoRetryEnabled) return
                    downloadsMap.values
                        .filter { it.status == "error" && !pausedByUser.contains(it.id) }
                        .forEach { record ->
                            resumeDownload(record.id)
                        }
                }
            })
        } catch (_: Exception) {
            // Ignore on restricted environments
        }
    }

    fun addListener(listener: Listener) {
        listeners.add(listener)
    }

    fun removeListener(listener: Listener) {
        listeners.remove(listener)
    }

    fun getAllDownloads(): List<DownloadRecord> {
        return downloadsMap.values.sortedByDescending { it.createdAt }
    }

    fun getDownload(id: String): DownloadRecord? = downloadsMap[id]

    fun hasActiveDownloads(): Boolean {
        return downloadsMap.values.any { it.status == "downloading" || it.status == "queued" }
    }

    fun updateGlobalSettings(defaultThreads: Int, speedLimitKbps: Int, autoRetry: Boolean) {
        this.defaultThreadCount = defaultThreads.coerceIn(8, 16)
        this.globalSpeedLimitKbps = speedLimitKbps.coerceAtLeast(0)
        this.autoRetryEnabled = autoRetry
        downloadsMap.values.forEach { rec ->
            rec.speedLimitKbps = this.globalSpeedLimitKbps
            db.upsertDownload(rec)
        }
    }

    fun startDownload(
        url: String,
        requestedFileName: String? = null,
        requestedThreads: Int? = null,
        requestedSpeedLimitKbps: Int? = null
    ): DownloadRecord {
        val id = "dl_${System.currentTimeMillis()}_${UUID.randomUUID().toString().take(6)}"
        val threads = (requestedThreads ?: defaultThreadCount).coerceIn(8, 16)
        val speedLimit = (requestedSpeedLimitKbps ?: globalSpeedLimitKbps).coerceAtLeast(0)
        val fileName = sanitizeFileName(
            requestedFileName?.takeIf { it.isNotBlank() } ?: deriveFileNameFromUrl(url)
        )
        val tempDir = File(appContext.filesDir, "turbo_downloads").apply { mkdirs() }
        val tempFile = File(tempDir, "${id}_$fileName.part")

        val record = DownloadRecord(
            id = id,
            url = url,
            fileName = fileName,
            tempFilePath = tempFile.absolutePath,
            threadCount = threads,
            speedLimitKbps = speedLimit,
            status = "queued",
            createdAt = System.currentTimeMillis()
        )

        downloadsMap[id] = record
        db.upsertDownload(record)
        notifyStateChanged(record)
        notifyProgressSnapshot()

        launchDownloadJob(record)
        return record
    }

    fun pauseDownload(id: String) {
        val record = downloadsMap[id] ?: return
        pausedByUser.add(id)
        activeJobs.remove(id)?.cancel()

        record.status = "paused"
        record.speedBytesPerSec = 0L
        record.activeThreads = 0
        record.etaSeconds = 0L
        db.updateDownloadProgressAndStatus(id, record.downloadedBytes, "paused")
        notifyStateChanged(record)
        notifyProgressSnapshot()
    }

    fun resumeDownload(id: String) {
        val record = downloadsMap[id] ?: db.getDownload(id)?.also { downloadsMap[id] = it } ?: return
        if (record.status == "completed") return
        if (activeJobs[id]?.isActive == true) return

        pausedByUser.remove(id)
        cancelledIds.remove(id)
        record.status = "queued"
        record.errorMessage = null
        db.updateDownloadProgressAndStatus(id, record.downloadedBytes, "queued", null)
        notifyStateChanged(record)
        notifyProgressSnapshot()

        launchDownloadJob(record)
    }

    fun cancelDownload(id: String, deleteFile: Boolean = true) {
        cancelledIds.add(id)
        pausedByUser.remove(id)
        activeJobs.remove(id)?.cancel()

        val record = downloadsMap.remove(id)
        db.deleteDownload(id)
        if (deleteFile && record != null) {
            try {
                File(record.tempFilePath).delete()
            } catch (_: Exception) {
            }
        }
        notifyProgressSnapshot()
    }

    private fun launchDownloadJob(record: DownloadRecord) {
        ensureTelemetryLoop()
        val job = scope.launch {
            try {
                executeDownload(record)
            } catch (_: CancellationException) {
                // Handled gracefully by pause/cancel
            } catch (e: Exception) {
                if (!pausedByUser.contains(record.id) && !cancelledIds.contains(record.id)) {
                    record.status = "error"
                    record.speedBytesPerSec = 0L
                    record.activeThreads = 0
                    record.etaSeconds = 0L
                    record.errorMessage = e.message ?: "Network error"
                    db.updateDownloadProgressAndStatus(
                        record.id,
                        record.downloadedBytes,
                        "error",
                        record.errorMessage
                    )
                    notifyStateChanged(record)
                    notifyProgressSnapshot()
                }
            } finally {
                activeJobs.remove(record.id)
            }
        }
        activeJobs[record.id] = job
    }

    private suspend fun executeDownload(record: DownloadRecord) {
        // Step 1: Probe metadata if not yet initialized
        if (record.totalBytes <= 0L || record.chunks.isEmpty()) {
            val probe = probeRemoteFile(record.url)
            record.totalBytes = probe.contentLength
            record.supportsRanges = probe.supportsRanges && probe.contentLength >= MIN_CHUNK_SIZE_BYTES
            if (!probe.suggestedFileName.isNullOrBlank()) {
                record.fileName = sanitizeFileName(probe.suggestedFileName)
            }

            val partFile = File(record.tempFilePath)
            partFile.parentFile?.mkdirs()
            if (record.totalBytes > 0L && !partFile.exists()) {
                RandomAccessFile(partFile, "rw").use { raf ->
                    raf.setLength(record.totalBytes)
                }
            }

            val chunkCount = if (record.supportsRanges) {
                val maxBySize = (record.totalBytes / MIN_CHUNK_SIZE_BYTES).toInt().coerceAtLeast(1)
                record.threadCount.coerceIn(8, 16).coerceAtMost(maxBySize).coerceAtLeast(1)
            } else {
                1
            }

            val chunks = mutableListOf<DownloadChunkRecord>()
            if (record.totalBytes > 0L && chunkCount > 1) {
                val chunkSize = record.totalBytes / chunkCount
                for (i in 0 until chunkCount) {
                    val start = i * chunkSize
                    val end = if (i == chunkCount - 1) record.totalBytes - 1L else (start + chunkSize - 1L)
                    chunks.add(
                        DownloadChunkRecord(
                            downloadId = record.id,
                            chunkIndex = i,
                            startByte = start,
                            endByte = end,
                            downloadedBytes = 0L,
                            completed = false
                        )
                    )
                }
            } else {
                chunks.add(
                    DownloadChunkRecord(
                        downloadId = record.id,
                        chunkIndex = 0,
                        startByte = 0L,
                        endByte = if (record.totalBytes > 0L) record.totalBytes - 1L else Long.MAX_VALUE,
                        downloadedBytes = 0L,
                        completed = false
                    )
                )
            }

            record.chunks = chunks
            db.upsertDownload(record)
            db.saveChunks(record.id, chunks)
        }

        record.status = "downloading"
        record.errorMessage = null
        db.updateDownloadProgressAndStatus(record.id, record.downloadedBytes, "downloading", null)
        notifyStateChanged(record)

        val activeCounter = AtomicInteger(0)
        val totalDownloadedAtomic = AtomicLong(record.chunks.sumOf { it.downloadedBytes })
        val windowBytesAtomic = AtomicLong(0L)
        val speedLimiter = TokenBucketLimiter {
            val limit = if (record.speedLimitKbps > 0) record.speedLimitKbps else globalSpeedLimitKbps
            limit * 1024L
        }

        // Background speed & ETA sampler scoped to this download
        val samplerJob = scope.launch {
            var lastSampleMs = System.currentTimeMillis()
            while (isActive && record.status == "downloading") {
                delay(500)
                val now = System.currentTimeMillis()
                val elapsedSec = ((now - lastSampleMs).coerceAtLeast(100L)) / 1000.0
                lastSampleMs = now

                val deltaBytes = windowBytesAtomic.getAndSet(0L)
                val instantSpeed = (deltaBytes / elapsedSec).toLong().coerceAtLeast(0L)
                record.speedBytesPerSec = if (record.speedBytesPerSec == 0L) {
                    instantSpeed
                } else {
                    ((record.speedBytesPerSec * 0.45) + (instantSpeed * 0.55)).toLong()
                }
                record.downloadedBytes = totalDownloadedAtomic.get()
                record.activeThreads = activeCounter.get()
                record.etaSeconds = if (record.totalBytes > 0L && record.speedBytesPerSec > 0L) {
                    ((record.totalBytes - record.downloadedBytes).coerceAtLeast(0L)) / record.speedBytesPerSec
                } else {
                    0L
                }
                db.updateDownloadProgressAndStatus(record.id, record.downloadedBytes, "downloading")
            }
        }

        try {
            coroutineScope {
                val pendingChunks = record.chunks.filter { !it.completed }
                pendingChunks.map { chunk ->
                    async(Dispatchers.IO) {
                        downloadChunkWithRetries(
                            record = record,
                            chunk = chunk,
                            activeCounter = activeCounter,
                            totalDownloadedAtomic = totalDownloadedAtomic,
                            windowBytesAtomic = windowBytesAtomic,
                            speedLimiter = speedLimiter
                        )
                    }
                }.awaitAll()
            }
        } finally {
            samplerJob.cancel()
        }

        if (pausedByUser.contains(record.id) || cancelledIds.contains(record.id)) {
            return
        }

        // All chunks finished -> export cleanly to public Downloads/SuperBroswer
        val exportedUri = exportToPublicDownloads(File(record.tempFilePath), record.fileName)
        record.publicUri = exportedUri
        record.downloadedBytes = if (record.totalBytes > 0L) record.totalBytes else totalDownloadedAtomic.get()
        if (record.totalBytes <= 0L) {
            record.totalBytes = record.downloadedBytes
        }
        record.speedBytesPerSec = 0L
        record.activeThreads = 0
        record.etaSeconds = 0L
        record.status = "completed"
        record.errorMessage = null

        db.upsertDownload(record)
        db.saveChunks(record.id, record.chunks)
        notifyStateChanged(record)
        notifyProgressSnapshot()
    }

    private suspend fun downloadChunkWithRetries(
        record: DownloadRecord,
        chunk: DownloadChunkRecord,
        activeCounter: AtomicInteger,
        totalDownloadedAtomic: AtomicLong,
        windowBytesAtomic: AtomicLong,
        speedLimiter: TokenBucketLimiter
    ) {
        var attempt = 0
        while (true) {
            if (pausedByUser.contains(record.id) || cancelledIds.contains(record.id)) {
                throw CancellationException("Download paused or cancelled")
            }

            activeCounter.incrementAndGet()
            try {
                downloadChunkStream(
                    record = record,
                    chunk = chunk,
                    totalDownloadedAtomic = totalDownloadedAtomic,
                    windowBytesAtomic = windowBytesAtomic,
                    speedLimiter = speedLimiter
                )
                return
            } catch (ce: CancellationException) {
                throw ce
            } catch (ioe: IOException) {
                attempt++
                db.updateChunkProgress(record.id, chunk.chunkIndex, chunk.downloadedBytes, chunk.completed)
                if (!autoRetryEnabled || attempt >= MAX_RETRY_ATTEMPTS) {
                    throw ioe
                }
                delay((1000L * attempt * attempt).coerceAtMost(10_000L))
            } finally {
                activeCounter.decrementAndGet()
            }
        }
    }

    private suspend fun downloadChunkStream(
        record: DownloadRecord,
        chunk: DownloadChunkRecord,
        totalDownloadedAtomic: AtomicLong,
        windowBytesAtomic: AtomicLong,
        speedLimiter: TokenBucketLimiter
    ) {
        val resumeOffset = chunk.startByte + chunk.downloadedBytes
        if (record.supportsRanges && resumeOffset > chunk.endByte) {
            chunk.completed = true
            db.updateChunkProgress(record.id, chunk.chunkIndex, chunk.downloadedBytes, true)
            return
        }

        val reqBuilder = Request.Builder()
            .url(record.url)
            .header("User-Agent", "SuperBroswer/1.0 Android TurboDownloader")

        if (record.supportsRanges) {
            reqBuilder.header("Range", "bytes=$resumeOffset-${chunk.endByte}")
        }

        client.newCall(reqBuilder.build()).execute().use { response ->
            if (!response.isSuccessful && response.code != 206) {
                throw IOException("HTTP ${response.code}")
            }
            val body = response.body ?: throw IOException("Empty response body")

            // If server ignored Range header (HTTP 200 instead of 206) on a resumed chunk, reset offset cleanly
            val writePosition = if (response.code == 206) resumeOffset else {
                if (chunk.chunkIndex == 0) {
                    totalDownloadedAtomic.addAndGet(-chunk.downloadedBytes)
                    chunk.downloadedBytes = 0L
                }
                chunk.startByte
            }

            RandomAccessFile(File(record.tempFilePath), "rw").use { raf ->
                raf.seek(writePosition)
                val buffer = ByteArray(CHUNK_BUFFER_SIZE)
                var bytesSinceFlush = 0L

                body.byteStream().use { input ->
                    while (true) {
                        if (pausedByUser.contains(record.id) || cancelledIds.contains(record.id)) {
                            db.updateChunkProgress(
                                record.id,
                                chunk.chunkIndex,
                                chunk.downloadedBytes,
                                false
                            )
                            throw CancellationException("Paused")
                        }

                        val read = input.read(buffer)
                        if (read == -1) break

                        speedLimiter.throttle(read)
                        raf.write(buffer, 0, read)

                        chunk.downloadedBytes += read
                        totalDownloadedAtomic.addAndGet(read.toLong())
                        windowBytesAtomic.addAndGet(read.toLong())
                        bytesSinceFlush += read

                        if (bytesSinceFlush >= 128 * 1024L) {
                            db.updateChunkProgress(
                                record.id,
                                chunk.chunkIndex,
                                chunk.downloadedBytes,
                                false
                            )
                            bytesSinceFlush = 0L
                        }
                    }
                }
            }

            chunk.completed = true
            db.updateChunkProgress(record.id, chunk.chunkIndex, chunk.downloadedBytes, true)
        }
    }

    private data class RemoteProbe(
        val contentLength: Long,
        val supportsRanges: Boolean,
        val suggestedFileName: String?
    )

    private fun probeRemoteFile(url: String): RemoteProbe {
        // Try HEAD first
        try {
            val headReq = Request.Builder()
                .url(url)
                .head()
                .header("User-Agent", "SuperBroswer/1.0 Android TurboDownloader")
                .build()
            client.newCall(headReq).execute().use { resp ->
                if (resp.isSuccessful) {
                    val length = resp.header("Content-Length")?.toLongOrNull() ?: -1L
                    val acceptRanges = resp.header("Accept-Ranges")?.lowercase() ?: ""
                    val dispName = parseContentDisposition(resp.header("Content-Disposition"))
                    if (length > 0L) {
                        return RemoteProbe(
                            contentLength = length,
                            supportsRanges = acceptRanges.contains("bytes"),
                            suggestedFileName = dispName
                        )
                    }
                }
            }
        } catch (_: Exception) {
            // Fallback to Range 0-0 GET probe
        }

        // Fallback: GET bytes=0-0
        val rangeReq = Request.Builder()
            .url(url)
            .header("Range", "bytes=0-0")
            .header("User-Agent", "SuperBroswer/1.0 Android TurboDownloader")
            .build()
        client.newCall(rangeReq).execute().use { resp ->
            val dispName = parseContentDisposition(resp.header("Content-Disposition"))
            val contentRange = resp.header("Content-Range")
            if (resp.code == 206 && contentRange != null) {
                val total = contentRange.substringAfter("/").toLongOrNull() ?: -1L
                return RemoteProbe(
                    contentLength = total,
                    supportsRanges = total > 0L,
                    suggestedFileName = dispName
                )
            }
            val length = resp.header("Content-Length")?.toLongOrNull() ?: -1L
            return RemoteProbe(
                contentLength = length,
                supportsRanges = false,
                suggestedFileName = dispName
            )
        }
    }

    private fun exportToPublicDownloads(sourceFile: File, fileName: String): String {
        val ext = fileName.substringAfterLast('.', "").lowercase()
        val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
            ?: "application/octet-stream"

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = appContext.contentResolver
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                put(MediaStore.Downloads.MIME_TYPE, mime)
                put(
                    MediaStore.Downloads.RELATIVE_PATH,
                    "${Environment.DIRECTORY_DOWNLOADS}/SuperBroswer"
                )
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: return sourceFile.absolutePath

            resolver.openOutputStream(uri)?.use { out ->
                FileInputStream(sourceFile).use { input ->
                    input.copyTo(out, 64 * 1024)
                }
            }
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
            sourceFile.delete()
            uri.toString()
        } else {
            val publicDir = File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                "SuperBroswer"
            ).apply { mkdirs() }
            val dest = File(publicDir, fileName)
            FileInputStream(sourceFile).use { input ->
                FileOutputStream(dest).use { out ->
                    input.copyTo(out, 64 * 1024)
                }
            }
            sourceFile.delete()
            dest.absolutePath
        }
    }

    private fun ensureTelemetryLoop() {
        if (telemetryJob?.isActive == true) return
        telemetryJob = scope.launch {
            while (isActive) {
                notifyProgressSnapshot()
                if (!hasActiveDownloads()) break
                delay(400)
            }
        }
    }

    private fun notifyProgressSnapshot() {
        val snapshot = getAllDownloads()
        listeners.forEach { listener ->
            try {
                listener.onProgressSnapshot(snapshot)
            } catch (_: Exception) {
            }
        }
    }

    private fun notifyStateChanged(record: DownloadRecord) {
        listeners.forEach { listener ->
            try {
                listener.onStateChanged(record)
            } catch (_: Exception) {
            }
        }
    }

    private fun parseContentDisposition(header: String?): String? {
        if (header.isNullOrBlank()) return null
        val regex = Regex("filename\\*?=(?:UTF-8'')?\"?([^\";]+)\"?", RegexOption.IGNORE_CASE)
        val match = regex.find(header) ?: return null
        return try {
            URLDecoder.decode(match.groupValues[1].trim(), "UTF-8")
        } catch (_: Exception) {
            match.groupValues[1].trim()
        }
    }

    private fun deriveFileNameFromUrl(url: String): String {
        val path = url.substringBefore('?').substringBefore('#')
        val candidate = path.substringAfterLast('/', "")
        return if (candidate.isNotBlank() && candidate.contains('.')) {
            try {
                URLDecoder.decode(candidate, "UTF-8")
            } catch (_: Exception) {
                candidate
            }
        } else {
            "download_${System.currentTimeMillis()}.bin"
        }
    }

    private fun sanitizeFileName(raw: String): String {
        return raw.replace(Regex("[\\\\/:*?\"<>|]"), "_").trim().ifEmpty { "download.bin" }
    }

    /**
     * Thread-safe token bucket limiter for dynamic download speed throttling.
     */
    private class TokenBucketLimiter(private val bytesPerSecProvider: () -> Long) {
        private var windowStartMs = System.currentTimeMillis()
        private var bytesInWindow = 0L

        @Synchronized
        fun throttle(chunkBytes: Int) {
            val limit = bytesPerSecProvider()
            if (limit <= 0L) return

            val now = System.currentTimeMillis()
            val elapsed = now - windowStartMs
            if (elapsed >= 1000L) {
                windowStartMs = now
                bytesInWindow = 0L
            }

            bytesInWindow += chunkBytes
            if (bytesInWindow > limit) {
                val sleepMs = (1000L - (System.currentTimeMillis() - windowStartMs)).coerceIn(10L, 1000L)
                try {
                    Thread.sleep(sleepMs)
                } catch (_: InterruptedException) {
                }
                windowStartMs = System.currentTimeMillis()
                bytesInWindow = 0L
            }
        }
    }
}
