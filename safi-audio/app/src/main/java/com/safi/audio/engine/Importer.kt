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
     * Decodes [uri] into an internal store. WAV, FLAC and Ogg Vorbis go through the bundled decoders at full depth;
     * everything else, including the audio track of videos, through the platform's codecs.
     */
    fun decode(uri: Uri, out: File, rate: Int, channels: Int, progress: NativeProgress): Imported {
        return open(uri, progress) {
            Native.decodeFd(it.fd, out.path, rate, channels, progress)?.let { r -> val p = r.split(';'); return@open Imported(p[0], p[1].toInt(), p[2].toInt(), p[3].toInt()) }
            platform(it, out, rate, channels, progress)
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

    private fun platform(pfd: ParcelFileDescriptor, out: File, rate: Int, channels: Int, progress: NativeProgress): Imported {
        val ex = MediaExtractor(); var codec: MediaCodec? = null; var writer = 0L
        try {
            try { ex.setDataSource(pfd.fileDescriptor) } catch (e: IOException) { throw unsupported() }
            val track = (0 until ex.trackCount).firstOrNull { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME).orEmpty().startsWith("audio/") } ?: throw IOException(tr("لا يحتوي هذا الملف على مسار صوتي", "This file has no audio track"))
            ex.selectTrack(track)
            val f = ex.getTrackFormat(track); val mime = f.getString(MediaFormat.KEY_MIME)!!
            val total = if (f.containsKey(MediaFormat.KEY_DURATION)) f.getLong(MediaFormat.KEY_DURATION) else 0L
            val srcRate0 = f.getInteger(MediaFormat.KEY_SAMPLE_RATE); val srcCh0 = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
            // Android 8's codec layer crashes the process when asked to convert to float, so older systems keep their native 16 bit.
            if (Build.VERSION.SDK_INT >= 29) f.setInteger(MediaFormat.KEY_PCM_ENCODING, AudioFormat.ENCODING_PCM_FLOAT)
            val name = MediaCodecList(MediaCodecList.REGULAR_CODECS).findDecoderForFormat(MediaFormat.createAudioFormat(mime, srcRate0, srcCh0)) ?: throw unsupported()
            val c = MediaCodec.createByCodecName(name); codec = c
            c.configure(f, null, null, 0); c.start()
            var srcRate = srcRate0; var srcCh = srcCh0; var enc = AudioFormat.ENCODING_PCM_16BIT; var eosIn = false; var written = 0L
            val info = MediaCodec.BufferInfo(); var shorts = ShortArray(0); var floats = FloatArray(0); var idle = 0
            fun readFormat(o: MediaFormat) {
                srcRate = o.getInteger(MediaFormat.KEY_SAMPLE_RATE); srcCh = o.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
                enc = if (o.containsKey(MediaFormat.KEY_PCM_ENCODING)) o.getInteger(MediaFormat.KEY_PCM_ENCODING) else AudioFormat.ENCODING_PCM_16BIT
            }
            while (true) {
                if (!eosIn) {
                    val i = c.dequeueInputBuffer(5000)
                    if (i >= 0) {
                        val n = ex.readSampleData(c.getInputBuffer(i)!!, 0)
                        if (n < 0) { c.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); eosIn = true } else { c.queueInputBuffer(i, 0, n, maxOf(0, ex.sampleTime), 0); ex.advance() }
                    }
                }
                val o = c.dequeueOutputBuffer(info, 5000)
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    val before = srcRate to srcCh; readFormat(c.outputFormat)
                    if (writer != 0L && before != (srcRate to srcCh)) throw IOException(tr("يتغير تنسيق الصوت داخل الملف، وهذا غير مدعوم", "The audio format changes inside this file, which is not supported"))
                } else if (o >= 0) {
                    idle = 0
                    if (info.size > 0) {
                        val b = c.getOutputBuffer(o)!!.order(ByteOrder.LITTLE_ENDIAN); b.position(info.offset); b.limit(info.offset + info.size)
                        // Platform decoders of lossy formats deliver 16 bit; float output is kept at 24 bit.
                        if (writer == 0L) writer = Native.writerOpen(out.path, srcRate, srcCh, if (enc == AudioFormat.ENCODING_PCM_16BIT) 16 else 24, 0, rate, channels)
                        val frames: Int
                        when (enc) {
                            AudioFormat.ENCODING_PCM_FLOAT -> { val s = b.asFloatBuffer(); val n = s.remaining(); if (floats.size < n) floats = FloatArray(n); s.get(floats, 0, n); frames = n / srcCh; Native.writerFloats(writer, floats, frames) }
                            AudioFormat.ENCODING_PCM_16BIT -> { val s = b.asShortBuffer(); val n = s.remaining(); if (shorts.size < n) shorts = ShortArray(n); s.get(shorts, 0, n); frames = n / srcCh; Native.writerShorts(writer, shorts, frames) }
                            else -> {
                                val w = if (Build.VERSION.SDK_INT >= 31 && enc == AudioFormat.ENCODING_PCM_24BIT_PACKED) 3 else if (Build.VERSION.SDK_INT >= 31 && enc == AudioFormat.ENCODING_PCM_32BIT) 4 else throw unsupported()
                                val n = b.remaining() / w; if (floats.size < n) floats = FloatArray(n)
                                for (k in 0 until n) floats[k] = if (w == 4) b.getInt() / 2147483648f else (((b.get().toInt() and 255) shl 8) or ((b.get().toInt() and 255) shl 16) or (b.get().toInt() shl 24)) / 2147483648f
                                frames = n / srcCh; Native.writerFloats(writer, floats, frames)
                            }
                        }
                        written += frames
                    }
                    c.releaseOutputBuffer(o, false)
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
                    if (!progress.onProgress(if (total > 0) (info.presentationTimeUs.toFloat() / total).coerceIn(0f, 1f) else 0f)) throw CancellationException()
                } else if (eosIn && ++idle > 400) break
            }
            if (writer == 0L || written == 0L) throw IOException(tr("لا يحتوي الملف على صوت قابل للقراءة", "The file contains no readable audio"))
            val h = writer; writer = 0; Native.writerFinish(h)
            return Imported(when { mime.contains("mp4a") -> "AAC"; mime.endsWith("mpeg") -> "MP3"; mime.endsWith("opus") -> "Opus"; else -> mime.substringAfter('/').uppercase() }, srcRate, srcCh, 0)
        } catch (e: MediaCodec.CodecException) {
            throw IOException(tr("الملف تالف أو لا يمكن فك ترميزه", "The file is damaged or cannot be decoded"), e)
        } finally {
            if (writer != 0L) Native.writerAbort(writer)
            codec?.let { runCatching { it.stop() }; it.release() }; ex.release()
        }
    }
}
