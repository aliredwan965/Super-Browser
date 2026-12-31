package com.aliredwan.superbroswer.downloader

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject

data class DownloadChunkRecord(
    val downloadId: String,
    val chunkIndex: Int,
    val startByte: Long,
    val endByte: Long,
    var downloadedBytes: Long,
    var completed: Boolean
) {
    fun progressPercent(): Double {
        val span = (endByte - startByte + 1L).coerceAtLeast(1L)
        if (completed) return 100.0
        return ((downloadedBytes.toDouble() / span.toDouble()) * 100.0).coerceIn(0.0, 100.0)
    }
}

data class DownloadRecord(
    val id: String,
    val url: String,
    var fileName: String,
    var tempFilePath: String,
    var publicUri: String? = null,
    var totalBytes: Long = 0L,
    var downloadedBytes: Long = 0L,
    var speedBytesPerSec: Long = 0L,
    var etaSeconds: Long = 0L,
    var threadCount: Int = 12,
    var activeThreads: Int = 0,
    var speedLimitKbps: Int = 0,
    var status: String = "queued", // queued, downloading, paused, completed, error, cancelled
    var supportsRanges: Boolean = false,
    var errorMessage: String? = null,
    val createdAt: Long = System.currentTimeMillis(),
    var chunks: List<DownloadChunkRecord> = emptyList()
) {
    fun toJSObject(): JSObject {
        val obj = JSObject()
        obj.put("id", id)
        obj.put("url", url)
        obj.put("fileName", fileName)
        obj.put("filePath", publicUri ?: tempFilePath)
        obj.put("totalBytes", totalBytes)
        obj.put("downloadedBytes", downloadedBytes)
        obj.put("speedBytesPerSec", speedBytesPerSec)
        obj.put("etaSeconds", etaSeconds)
        obj.put("threadCount", threadCount)
        obj.put("activeThreads", activeThreads)
        obj.put("speedLimitKbps", speedLimitKbps)
        obj.put("status", status)
        obj.put("supportsRanges", supportsRanges)
        obj.put("createdAt", createdAt)
        if (!errorMessage.isNullOrEmpty()) {
            obj.put("errorMessage", errorMessage)
        }
        val chunkArray = JSArray()
        if (chunks.isNotEmpty()) {
            chunks.sortedBy { it.chunkIndex }.forEach { chunk ->
                chunkArray.put(chunk.progressPercent())
            }
        } else {
            val pct = if (totalBytes > 0L) {
                ((downloadedBytes.toDouble() / totalBytes.toDouble()) * 100.0).coerceIn(0.0, 100.0)
            } else if (status == "completed") 100.0 else 0.0
            chunkArray.put(pct)
        }
        obj.put("chunks", chunkArray)
        return obj
    }
}
