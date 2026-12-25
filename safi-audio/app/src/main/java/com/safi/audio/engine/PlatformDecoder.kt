package com.safi.audio.engine

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecList
import android.media.MediaExtractor
import android.media.MediaFormat
import android.os.Build
import com.safi.audio.data.tr
import java.io.File
import java.io.FileDescriptor
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CancellationException

/**
 * Decodes the audio track of a file with the phone's own codecs. Only for what the engine does not read itself: some phones
 * need several milliseconds for every 20 ms of sound here, whatever is done to keep the codec busy.
 */
class PlatformDecoder(private val fd: FileDescriptor, private val out: File, private val rate: Int, private val channels: Int, private val progress: NativeProgress) {
    private class Shape(val rate: Int, val channels: Int, val encoding: Int)

    private var shown = 0f
    private fun report(p: Float) { shown = maxOf(shown, p.coerceIn(0f, 1f)); if (!progress.onProgress(shown)) throw CancellationException() }

    fun decode(): Imported {
        val ex = MediaExtractor()
        try {
            try { ex.setDataSource(fd) } catch (e: IOException) { throw unsupported() }
            val track = (0 until ex.trackCount).firstOrNull { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME).orEmpty().startsWith("audio/") } ?: throw IOException(tr("لا يحتوي هذا الملف على مسار صوتي", "This file has no audio track"))
            ex.selectTrack(track); val f = ex.getTrackFormat(track); val mime = f.getString(MediaFormat.KEY_MIME)!!
            val total = if (f.containsKey(MediaFormat.KEY_DURATION)) f.getLong(MediaFormat.KEY_DURATION) else 0L
            // Android 8's codec layer crashes the process when asked to convert to float, so older systems keep their native 16 bit.
            if (Build.VERSION.SDK_INT >= 29) f.setInteger(MediaFormat.KEY_PCM_ENCODING, AudioFormat.ENCODING_PCM_FLOAT)
            val name = MediaCodecList(MediaCodecList.REGULAR_CODECS).findDecoderForFormat(MediaFormat.createAudioFormat(mime, f.getInteger(MediaFormat.KEY_SAMPLE_RATE), f.getInteger(MediaFormat.KEY_CHANNEL_COUNT))) ?: throw unsupported()
            val open = { MediaCodec.createByCodecName(name).also { c -> try { c.configure(f, null, null, 0); c.start() } catch (e: Exception) { c.release(); throw e } } }
            val shape = whole(ex, open, total)
            return Imported(when { mime.contains("mp4a") -> "AAC"; mime.endsWith("mpeg") -> "MP3"; mime.endsWith("opus") -> "Opus"; else -> mime.substringAfter('/').uppercase() }, shape.rate, shape.channels, 0)
        } catch (e: MediaCodec.CodecException) {
            throw IOException(tr("الملف تالف أو لا يمكن فك ترميزه", "The file is damaged or cannot be decoded"), e)
        } finally { ex.release() }
    }

    private fun unsupported() = IOException(tr("صيغة هذا الملف غير مدعومة على هذا الجهاز", "This device cannot read this file format"))
    private fun writer(s: Shape) = Native.writerOpen(out.path, s.rate, s.channels, if (s.encoding == AudioFormat.ENCODING_PCM_16BIT) 16 else 24, 0, rate, channels)
    private fun shape(o: MediaFormat) = Shape(o.getInteger(MediaFormat.KEY_SAMPLE_RATE), o.getInteger(MediaFormat.KEY_CHANNEL_COUNT), if (o.containsKey(MediaFormat.KEY_PCM_ENCODING)) o.getInteger(MediaFormat.KEY_PCM_ENCODING) else AudioFormat.ENCODING_PCM_16BIT)
    private fun changed() = IOException(tr("يتغير تنسيق الصوت داخل الملف، وهذا غير مدعوم", "The audio format changes inside this file, which is not supported"))

    /** Keeps both queues of [c] moving until the end of the stream. [fill] returns null at the end, otherwise size and time. */
    private fun pump(c: MediaCodec, fill: (ByteBuffer) -> Pair<Int, Long>?, format: (Shape) -> Unit, sound: (ByteBuffer, Long) -> Unit) {
        val info = MediaCodec.BufferInfo(); var fed = false; var last = System.nanoTime()
        while (true) {
            var moved = false
            while (!fed) {
                val i = c.dequeueInputBuffer(0); if (i < 0) break
                val p = fill(c.getInputBuffer(i)!!); moved = true
                if (p == null) { c.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fed = true } else c.queueInputBuffer(i, 0, p.first, p.second, 0)
            }
            while (true) {
                val o = c.dequeueOutputBuffer(info, if (moved) 0 else 2000)
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) format(shape(c.outputFormat)) else if (o >= 0) {
                    if (info.size > 0) { val b = c.getOutputBuffer(o)!!.order(ByteOrder.LITTLE_ENDIAN); b.position(info.offset); b.limit(info.offset + info.size); sound(b, info.presentationTimeUs) }
                    c.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
                } else break
                moved = true
            }
            val now = System.nanoTime(); if (moved) last = now else if (now - last > 5_000_000_000L) { if (fed) return; throw IOException(tr("توقف مفكك الترميز عن الاستجابة", "The decoder stopped responding")) }
        }
    }

    /** Appends the samples of [b] to [x] at [at] and returns how many there were. */
    private fun convert(b: ByteBuffer, encoding: Int, grow: (Int) -> FloatArray, at: Int, scratch: Array<ShortArray>): Int = when (encoding) {
        AudioFormat.ENCODING_PCM_FLOAT -> { val s = b.asFloatBuffer(); val n = s.remaining(); s.get(grow(at + n), at, n); n }
        AudioFormat.ENCODING_PCM_16BIT -> { val s = b.asShortBuffer(); val n = s.remaining(); if (scratch[0].size < n) scratch[0] = ShortArray(n); val t = scratch[0]; s.get(t, 0, n); val x = grow(at + n); for (k in 0 until n) x[at + k] = t[k] / 32768f; n }
        else -> {
            val w = if (Build.VERSION.SDK_INT >= 31 && encoding == AudioFormat.ENCODING_PCM_24BIT_PACKED) 3 else if (Build.VERSION.SDK_INT >= 31 && encoding == AudioFormat.ENCODING_PCM_32BIT) 4 else throw unsupported()
            val n = b.remaining() / w; val x = grow(at + n)
            for (k in 0 until n) x[at + k] = if (w == 4) b.getInt() / 2147483648f else (((b.get().toInt() and 255) shl 8) or ((b.get().toInt() and 255) shl 16) or (b.get().toInt() shl 24)) / 2147483648f
            n
        }
    }

    private fun whole(ex: MediaExtractor, open: () -> MediaCodec, total: Long): Shape {
        val c = open(); var w = 0L; var s: Shape? = null; var x = FloatArray(1 shl 16); var n = 0; val scratch = arrayOf(ShortArray(0))
        try {
            fun put() { val q = s!!; if (n >= q.channels) { if (w == 0L) w = writer(q); Native.writerFloats(w, x, n / q.channels) }; n = 0 }
            pump(c, { b -> val k = ex.readSampleData(b, 0); if (k < 0) null else (k to maxOf(0, ex.sampleTime)).also { ex.advance() } },
                { q -> s?.let { if (it.rate != q.rate || it.channels != q.channels) { if (w != 0L || n > 0) throw changed() } }; s = q },
                { b, t ->
                    val q = s ?: shape(c.outputFormat).also { s = it }
                    n += convert(b, q.encoding, { k -> if (x.size < k) x = x.copyOf(maxOf(k, x.size * 2)); x }, n, scratch)
                    if (n >= 1 shl 15) { put(); report(if (total > 0) t.toFloat() / total else 0f) }
                })
            if (s != null) put()
            if (w == 0L) throw IOException(tr("لا يحتوي الملف على صوت قابل للقراءة", "The file contains no readable audio"))
            val h = w; w = 0; Native.writerFinish(h); return s!!
        } finally { if (w != 0L) Native.writerAbort(w); runCatching { c.stop() }; c.release() }
    }
}
