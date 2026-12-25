package com.safi.audio.engine

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecList
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.Build
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import com.safi.audio.data.tr
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CancellationException

/** What the user sees before anything is processed. */
data class MediaInfo(val uri: Uri, val name: String, val format: String, val seconds: Double, val rate: Int, val channels: Int, val bits: Int, val size: Long, val video: Boolean)

/** Metadata of a finished import. */
data class Imported(val format: String, val rate: Int, val channels: Int, val bits: Int)

class Importer(private val context: Context) {

    fun probe(uri: Uri): MediaInfo {
        var name = uri.lastPathSegment?.substringAfterLast('/') ?: "audio"; var size = -1L
        runCatching {
            context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
                if (c.moveToFirst()) { c.getString(0)?.let { name = it }; if (!c.isNull(1)) size = c.getLong(1) }
            }
        }
        return open(uri, { true }) { pfd ->
            if (size < 0) size = pfd.statSize
            header(pfd)?.let { h -> return@open MediaInfo(uri, name, h.format, h.seconds, h.rate, h.channels, h.bits, size, false) }
            val ex = MediaExtractor()
            try {
                try { ex.setDataSource(pfd.fileDescriptor) } catch (e: IOException) { throw unsupported() }
                val tracks = (0 until ex.trackCount).map { ex.getTrackFormat(it) }
                val a = tracks.firstOrNull { it.getString(MediaFormat.KEY_MIME).orEmpty().startsWith("audio/") } ?: throw IOException(tr("لا يحتوي هذا الملف على مسار صوتي", "This file has no audio track"))
                val video = tracks.any { it.getString(MediaFormat.KEY_MIME).orEmpty().startsWith("video/") }
                val us = if (a.containsKey(MediaFormat.KEY_DURATION)) a.getLong(MediaFormat.KEY_DURATION) else 0
                MediaInfo(uri, name, label(a.getString(MediaFormat.KEY_MIME)!!, name, video), us / 1e6, a.getInteger(MediaFormat.KEY_SAMPLE_RATE), a.getInteger(MediaFormat.KEY_CHANNEL_COUNT), 0, size, video)
            } finally { ex.release() }
        }
    }

    private class Header(val format: String, val seconds: Double, val rate: Int, val channels: Int, val bits: Int)

    /** Exact WAV and FLAC details, including the bit depth the platform does not report. */
    private fun header(pfd: ParcelFileDescriptor): Header? = runCatching {
        val file = FileInputStream(pfd.fileDescriptor).channel
        fun at(pos: Long, n: Int): ByteBuffer = ByteBuffer.allocate(n).also { b -> while (b.hasRemaining()) if (file.read(b, pos + b.position()) <= 0) break; b.flip(); b.order(ByteOrder.LITTLE_ENDIAN) }
        val m = at(0, 12); if (m.remaining() < 12) return null
        val id = String(ByteArray(4).also { m.get(it) }, Charsets.ISO_8859_1)
        if (id == "fLaC") {
            val b = at(8, 34).order(ByteOrder.BIG_ENDIAN); val x = b.getLong(10)
            val rate = (x ushr 44).toInt(); val ch = ((x ushr 41) and 7).toInt() + 1; val bits = ((x ushr 36) and 31).toInt() + 1; val n = x and 0xFFFFFFFFFL
            return Header("FLAC", n.toDouble() / rate, rate, ch, bits)
        }
        if (id != "RIFF" && id != "RF64") return null
        var p = 12L; var rate = 0; var ch = 0; var bits = 0; var align = 1; var big = 0L
        repeat(64) {
            val c = at(p, 8); if (c.remaining() < 8) return null
            val cid = String(ByteArray(4).also { c.get(it) }, Charsets.ISO_8859_1); val n = c.getInt(4).toLong() and 0xFFFFFFFFL
            when (cid) {
                "ds64" -> big = at(p + 8, 16).getLong(8)
                "fmt " -> at(p + 8, 16).let { f -> ch = f.getShort(2).toInt(); rate = f.getInt(4); align = f.getShort(12).toInt(); bits = f.getShort(14).toInt() }
                "data" -> { val len = if (n == 0xFFFFFFFFL && big > 0) big else minOf(n, pfd.statSize - p - 8); return Header("WAV", len.toDouble() / align / rate, rate, ch, bits) }
            }
            p += 8 + n + (n and 1)
        }
        null
    }.getOrNull()

    private fun label(mime: String, name: String, video: Boolean): String {
        val ext = name.substringAfterLast('.', "").uppercase().takeIf { it.length in 2..4 }
        val codec = when {
            mime.contains("mp4a") || mime.contains("aac") -> "AAC"
            mime.endsWith("mpeg") -> "MP3"
            mime.endsWith("vorbis") -> "OGG Vorbis"
            mime.endsWith("opus") -> "Opus"
            mime.endsWith("flac") -> "FLAC"
            mime.endsWith("raw") -> "PCM"
            else -> mime.substringAfter('/').uppercase()
        }
        return if (ext != null && ext != codec && (video || ext in setOf("M4A", "MKA"))) "$ext ($codec)" else codec
    }

    /**
     * Decodes [uri] into an internal store. WAV, FLAC, Ogg, MP3, AAC and Opus, also as the sound of MP4 videos, go through the bundled decoders;
     * everything else, including the audio track of videos, through the platform's codecs.
     */
    fun decode(uri: Uri, out: File, rate: Int, channels: Int, progress: NativeProgress): Imported {
        return open(uri, progress) {
            Native.decodeFd(it.fd, out.path, rate, channels, progress)?.let { r -> val p = r.split(';'); return@open Imported(p[0], p[1].toInt(), p[2].toInt(), p[3].toInt()) }
            PlatformDecoder(it.fileDescriptor, out, rate, channels, progress).decode()
        }
    }

    /** Cloud providers may hand out pipes; reading headers and decoding need random access, so those are copied to the cache first. */
    private fun <T> open(uri: Uri, progress: NativeProgress, use: (ParcelFileDescriptor) -> T): T {
        val pfd = context.contentResolver.openFileDescriptor(uri, "r") ?: throw IOException(tr("تعذر فتح الملف", "The file cannot be opened"))
        if (runCatching { FileInputStream(pfd.fileDescriptor).channel.position(0) }.isSuccess) return pfd.use(use)
        val copy = File.createTempFile("import", null, context.cacheDir)
        try {
            ParcelFileDescriptor.AutoCloseInputStream(pfd).use { i -> copy.outputStream().use { o ->
                val b = ByteArray(1 shl 16); while (true) { val n = i.read(b); if (n < 0) break; o.write(b, 0, n); if (!progress.onProgress(0f)) throw CancellationException() } } }
            return ParcelFileDescriptor.open(copy, ParcelFileDescriptor.MODE_READ_ONLY).use(use)
        } finally { copy.delete() }
    }

    private fun unsupported() = IOException(tr("صيغة هذا الملف غير مدعومة على هذا الجهاز", "This device cannot read this file format"))
}
