package com.aliredwan.superbroswer.downloader

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/**
 * SQLite persistence layer storing downloads and exact per-chunk byte ranges
 * (start_byte, end_byte, downloaded_bytes, completed) so true Pause/Resume survives
 * app kills, network switches, or drops.
 */
class DownloadDatabaseHelper(context: Context) :
    SQLiteOpenHelper(context, DB_NAME, null, DB_VERSION) {

    companion object {
        private const val DB_NAME = "super_broswer_downloads.db"
        private const val DB_VERSION = 1

        private const val TABLE_DOWNLOADS = "downloads"
        private const val TABLE_CHUNKS = "download_chunks"
    }

    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.setForeignKeyConstraintsEnabled(true)
        db.enableWriteAheadLogging()
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE $TABLE_DOWNLOADS (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                file_name TEXT NOT NULL,
                temp_file_path TEXT NOT NULL,
                public_uri TEXT,
                total_bytes INTEGER NOT NULL DEFAULT 0,
                downloaded_bytes INTEGER NOT NULL DEFAULT 0,
                thread_count INTEGER NOT NULL DEFAULT 12,
                speed_limit_kbps INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'queued',
                supports_ranges INTEGER NOT NULL DEFAULT 0,
                error_message TEXT,
                created_at INTEGER NOT NULL
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE $TABLE_CHUNKS (
                download_id TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                start_byte INTEGER NOT NULL,
                end_byte INTEGER NOT NULL,
                downloaded_bytes INTEGER NOT NULL DEFAULT 0,
                completed INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (download_id, chunk_index),
                FOREIGN KEY (download_id) REFERENCES $TABLE_DOWNLOADS(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS $TABLE_CHUNKS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_DOWNLOADS")
        onCreate(db)
    }

    @Synchronized
    fun upsertDownload(record: DownloadRecord) {
        val db = writableDatabase
        val values = ContentValues().apply {
            put("id", record.id)
            put("url", record.url)
            put("file_name", record.fileName)
            put("temp_file_path", record.tempFilePath)
            put("public_uri", record.publicUri)
            put("total_bytes", record.totalBytes)
            put("downloaded_bytes", record.downloadedBytes)
            put("thread_count", record.threadCount)
            put("speed_limit_kbps", record.speedLimitKbps)
            put("status", record.status)
            put("supports_ranges", if (record.supportsRanges) 1 else 0)
            put("error_message", record.errorMessage)
            put("created_at", record.createdAt)
        }
        db.insertWithOnConflict(TABLE_DOWNLOADS, null, values, SQLiteDatabase.CONFLICT_REPLACE)
    }

    @Synchronized
    fun saveChunks(downloadId: String, chunks: List<DownloadChunkRecord>) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            db.delete(TABLE_CHUNKS, "download_id = ?", arrayOf(downloadId))
            for (chunk in chunks) {
                val values = ContentValues().apply {
                    put("download_id", chunk.downloadId)
                    put("chunk_index", chunk.chunkIndex)
                    put("start_byte", chunk.startByte)
                    put("end_byte", chunk.endByte)
                    put("downloaded_bytes", chunk.downloadedBytes)
                    put("completed", if (chunk.completed) 1 else 0)
                }
                db.insertWithOnConflict(TABLE_CHUNKS, null, values, SQLiteDatabase.CONFLICT_REPLACE)
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    @Synchronized
    fun updateChunkProgress(
        downloadId: String,
        chunkIndex: Int,
        downloadedBytes: Long,
        completed: Boolean
    ) {
        val db = writableDatabase
        val values = ContentValues().apply {
            put("downloaded_bytes", downloadedBytes)
            put("completed", if (completed) 1 else 0)
        }
        db.update(
            TABLE_CHUNKS,
            values,
            "download_id = ? AND chunk_index = ?",
            arrayOf(downloadId, chunkIndex.toString())
        )
    }

    @Synchronized
    fun updateDownloadProgressAndStatus(
        downloadId: String,
        downloadedBytes: Long,
        status: String,
        errorMessage: String? = null,
        publicUri: String? = null
    ) {
        val db = writableDatabase
        val values = ContentValues().apply {
            put("downloaded_bytes", downloadedBytes)
            put("status", status)
            put("error_message", errorMessage)
            if (publicUri != null) {
                put("public_uri", publicUri)
            }
        }
        db.update(TABLE_DOWNLOADS, values, "id = ?", arrayOf(downloadId))
    }

    @Synchronized
    fun deleteDownload(downloadId: String) {
        val db = writableDatabase
        db.delete(TABLE_CHUNKS, "download_id = ?", arrayOf(downloadId))
        db.delete(TABLE_DOWNLOADS, "id = ?", arrayOf(downloadId))
    }

    @Synchronized
    fun getChunks(downloadId: String): List<DownloadChunkRecord> {
        val db = readableDatabase
        val list = mutableListOf<DownloadChunkRecord>()
        db.query(
            TABLE_CHUNKS,
            null,
            "download_id = ?",
            arrayOf(downloadId),
            null,
            null,
            "chunk_index ASC"
        ).use { cursor ->
            while (cursor.moveToNext()) {
                list.add(
                    DownloadChunkRecord(
                        downloadId = cursor.getString(cursor.getColumnIndexOrThrow("download_id")),
                        chunkIndex = cursor.getInt(cursor.getColumnIndexOrThrow("chunk_index")),
                        startByte = cursor.getLong(cursor.getColumnIndexOrThrow("start_byte")),
                        endByte = cursor.getLong(cursor.getColumnIndexOrThrow("end_byte")),
                        downloadedBytes = cursor.getLong(cursor.getColumnIndexOrThrow("downloaded_bytes")),
                        completed = cursor.getInt(cursor.getColumnIndexOrThrow("completed")) == 1
                    )
                )
            }
        }
        return list
    }

    @Synchronized
    fun getDownload(downloadId: String): DownloadRecord? {
        val db = readableDatabase
        db.query(
            TABLE_DOWNLOADS,
            null,
            "id = ?",
            arrayOf(downloadId),
            null,
            null,
            null
        ).use { cursor ->
            if (!cursor.moveToFirst()) return null
            return readRecord(cursor).also { rec ->
                rec.chunks = getChunks(rec.id)
            }
        }
    }

    @Synchronized
    fun getAllDownloads(): List<DownloadRecord> {
        val db = readableDatabase
        val results = mutableListOf<DownloadRecord>()
        db.query(
            TABLE_DOWNLOADS,
            null,
            null,
            null,
            null,
            null,
            "created_at DESC"
        ).use { cursor ->
            while (cursor.moveToNext()) {
                val rec = readRecord(cursor)
                rec.chunks = getChunks(rec.id)
                results.add(rec)
            }
        }
        return results
    }

    private fun readRecord(cursor: android.database.Cursor): DownloadRecord {
        return DownloadRecord(
            id = cursor.getString(cursor.getColumnIndexOrThrow("id")),
            url = cursor.getString(cursor.getColumnIndexOrThrow("url")),
            fileName = cursor.getString(cursor.getColumnIndexOrThrow("file_name")),
            tempFilePath = cursor.getString(cursor.getColumnIndexOrThrow("temp_file_path")),
            publicUri = cursor.getString(cursor.getColumnIndexOrThrow("public_uri")),
            totalBytes = cursor.getLong(cursor.getColumnIndexOrThrow("total_bytes")),
            downloadedBytes = cursor.getLong(cursor.getColumnIndexOrThrow("downloaded_bytes")),
            threadCount = cursor.getInt(cursor.getColumnIndexOrThrow("thread_count")),
            speedLimitKbps = cursor.getInt(cursor.getColumnIndexOrThrow("speed_limit_kbps")),
            status = cursor.getString(cursor.getColumnIndexOrThrow("status")),
            supportsRanges = cursor.getInt(cursor.getColumnIndexOrThrow("supports_ranges")) == 1,
            errorMessage = cursor.getString(cursor.getColumnIndexOrThrow("error_message")),
            createdAt = cursor.getLong(cursor.getColumnIndexOrThrow("created_at"))
        )
    }
}
