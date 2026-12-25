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
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.Future
import java.util.concurrent.TimeUnit
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Decodes the audio track of a file with the phone's own codecs.
 *
 * Every access unit holds only some 20 ms, so waiting for each one before sending the next makes an hour take minutes.
 * Here the codec's queues are kept full, and long files are cut into overlapping pieces that several codecs decode at once.
 * Each joint is verified against the overlap; if a codec does not reproduce it, the file is decoded in one piece instead.
 */
class PlatformDecoder(private val fd: FileDescriptor, private val out: File, private val rate: Int, private val channels: Int, private val progress: NativeProgress) {
    /** How the last [decode] ran: codecs used at once, 1 when in one piece. */
    var lanesUsed = 0; private set

    private class JointFailed(m: String) : Exception(m)
    private class Shape(val rate: Int, val channels: Int, val encoding: Int)
    private class Packets(val first: Int, val data: ByteArray, val ends: IntArray, val times: LongArray)
    private class Pcm(val first: Int, val shape: Shape, val x: FloatArray, val frames: Int)

    private var shown = 0f
    private fun report(p: Float) { shown = maxOf(shown, p.coerceIn(0f, 1f)); if (!progress.onProgress(shown)) throw CancellationException() }

    fun decode(lanes: Int = (Runtime.getRuntime().availableProcessors() - 1).coerceIn(1, 4)): Imported {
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
            val shape = (if (lanes > 1 && total > 30_000_000L && mime in CUTTABLE) try { parallel(ex, open, total, lanes) } catch (e: CancellationException) { throw e } catch (e: JointFailed) { null } catch (e: ExecutionException) { null } catch (e: IllegalStateException) { null } else null)
                ?: run { ex.seekTo(0, MediaExtractor.SEEK_TO_CLOSEST_SYNC); whole(ex, open, total) }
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

    // ---- one piece

    private fun whole(ex: MediaExtractor, open: () -> MediaCodec, total: Long): Shape {
        lanesUsed = 1; val c = open(); var w = 0L; var s: Shape? = null; var x = FloatArray(1 shl 16); var n = 0; val scratch = arrayOf(ShortArray(0))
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

    // ---- several pieces at once

    private inner class Lane(private val open: () -> MediaCodec) {
        private var c: MediaCodec? = null; private var s: Shape? = null; private val scratch = arrayOf(ShortArray(0))
        @Volatile var stop = false

        fun run(p: Packets): Pcm {
            val c = this.c?.also { it.flush() } ?: open().also { this.c = it }
            var i = 0; var x = FloatArray(0); var n = 0; var got = false
            pump(c, { b -> if (stop) throw CancellationException(); if (i == p.ends.size) null else { val a = if (i == 0) 0 else p.ends[i - 1]; b.clear(); b.put(p.data, a, p.ends[i] - a); (p.ends[i] - a to p.times[i]).also { i++ } } },
                { q -> if (got && s!!.let { it.rate != q.rate || it.channels != q.channels }) throw JointFailed("format"); s = q },
                { b, _ ->
                    val q = s ?: shape(c.outputFormat).also { s = it }; got = true
                    // Room for the whole piece at once, estimated from its duration.
                    if (x.isEmpty()) x = FloatArray((((p.times.last() - p.times.first()) / 1e6 + 0.3) * q.rate).toInt() * q.channels)
                    n += convert(b, q.encoding, { k -> if (x.size < k) x = x.copyOf(maxOf(k, x.size * 5 / 4)); x }, n, scratch)
                })
            val q = s ?: throw JointFailed("no output"); return Pcm(p.first, q, x, n / q.channels)
        }
        fun close() { c?.let { runCatching { it.stop() }; it.release() }; c = null }
    }

    private fun parallel(ex: MediaExtractor, open: () -> MediaCodec, total: Long, lanes: Int): Shape {
        lanesUsed = lanes
        val pool = Executors.newFixedThreadPool(lanes); val all = java.util.Collections.synchronizedList(ArrayList<Lane>())
        val mine = object : ThreadLocal<Lane>() { override fun initialValue() = Lane(open).also { all.add(it) } }
        val queue = ArrayDeque<Future<Pcm>>(); var w = 0L
        try {
            // Reader: access units [first, first + n), the last [overlap] of which start the next piece again.
            var buf = ByteBuffer.allocateDirect(1 shl 16); var data = ByteArray(1 shl 18); var used = 0; val ends = ArrayList<Int>(); val times = ArrayList<Long>(); var first = 0; var over = false
            val trackRate = ex.getTrackFormat(ex.sampleTrackIndex).getInteger(MediaFormat.KEY_SAMPLE_RATE)
            val back = (maxOf(0.8, 16800.0 / trackRate) * 1e6).toLong()   // see [join] for what the overlap has to hold
            fun next(): Packets? {
                if (over) return null
                while (true) {
                    if (times.isNotEmpty() && times.last() - times.first() > PIECE_US + back) break
                    val size = if (Build.VERSION.SDK_INT >= 28) ex.sampleSize.toInt() else 0; if (size > buf.capacity()) buf = ByteBuffer.allocateDirect(size * 2)
                    val k = ex.readSampleData(buf, 0); if (k < 0) { over = true; break }
                    if (ex.sampleFlags and MediaExtractor.SAMPLE_FLAG_SYNC == 0) throw JointFailed("not cuttable")
                    if (data.size < used + k) data = data.copyOf(maxOf(used + k, data.size * 2))
                    buf.position(0); buf.limit(k); buf.get(data, used, k); buf.clear(); used += k; ends.add(used); times.add(maxOf(0, ex.sampleTime)); ex.advance()
                }
                if (times.isEmpty()) return null
                val p = Packets(first, data.copyOf(used), ends.toIntArray(), times.toLongArray())
                if (!over) {
                    val keep = times.indexOfFirst { it >= times.last() - back }.coerceAtLeast(1); val cut = ends[keep - 1]
                    System.arraycopy(data, cut, data, 0, used - cut); used -= cut
                    val e = ends.drop(keep).map { it - cut }; val t = times.drop(keep); ends.clear(); ends.addAll(e); times.clear(); times.addAll(t); first += keep
                }
                return p
            }
            var s: Shape? = null; var unit = 0.0; var lag = Int.MIN_VALUE; var cur = FloatArray(0); var at = 0; var curEnd = 0; var base = 0L   // cur[at until curEnd) starts at stream frame [base]
            var spf = 0.0; var doneUs = 0L; val lengths = ArrayDeque<Long>()
            while (true) {
                while (queue.size < lanes + 1) {
                    val p = next() ?: break
                    if (spf == 0.0) { if (p.times.size < 50) throw JointFailed("too few units"); spf = (p.times.last() - p.times[2]) / 1e6 / (p.times.size - 3) }
                    lengths.addLast(p.times.last()); queue.addLast(pool.submit<Pcm> { mine.get()!!.run(p) })
                }
                val head = queue.removeFirstOrNull() ?: break; val p = head.get(); doneUs = lengths.removeFirst()
                val q = s
                if (q == null) {
                    s = p.shape; unit = (spf * p.shape.rate).let { if (abs(it - it.roundToInt()) < 0.05) it.roundToInt().toDouble() else throw JointFailed("uneven units") }
                    w = writer(p.shape); cur = p.x; curEnd = p.frames
                } else {
                    if (p.shape.rate != q.rate || p.shape.channels != q.channels) throw JointFailed("format")
                    val c = q.channels; val e = (p.first * unit).toLong(); val j = joint(q.rate); val from = e + j.at
                    val i = (from - base).toInt() + at; if (i < at || i + j.length > curEnd) throw JointFailed("overlap")
                    val d = align(cur, i, p.x, j, p.frames, c, lag); lag = d; val k = j.at + d
                    for (n in 0 until j.length) { val g = (n + 0.5f) / j.length; for (z in 0 until c) { val o = (i + n) * c + z; cur[o] = cur[o] * (1 - g) + p.x[(k + n) * c + z] * g } }
                    put(w, cur, at, i + j.length, c); base = from + j.length; cur = p.x; at = k + j.length; curEnd = p.frames
                }
                report(if (total > 0) doneUs.toFloat() / total else 0f)
            }
            val q = s ?: throw JointFailed("empty"); put(w, cur, at, curEnd, q.channels)
            val h = w; w = 0; Native.writerFinish(h); return q
        } finally {
            if (w != 0L) Native.writerAbort(w)
            synchronized(all) { all.forEach { it.stop = true } }; queue.forEach { it.cancel(false) }; pool.shutdown(); pool.awaitTermination(10, TimeUnit.SECONDS); synchronized(all) { all.forEach { it.close() } }
        }
    }

    private fun put(w: Long, x: FloatArray, from: Int, to: Int, c: Int) { if (to > from) Native.writerFloats(w, if (from == 0) x else x.copyOfRange(from * c, to * c), to - from) }

    /** Where, relative to the start of a piece, it takes over from the one before; and how far codecs may shift their output. */
    private class Joint(val at: Int, val length: Int, val reach: Int)
    private fun joint(rate: Int): Joint { val reach = maxOf(rate * 15 / 100, 4500); return Joint(maxOf(rate * 4 / 10, reach + 2048), rate / 10, reach) }

    /** Finds the shift at which piece [b] continues [a]; codecs skip different amounts of start-up sound after a flush. */
    private fun align(a: FloatArray, i: Int, b: FloatArray, j: Joint, bFrames: Int, c: Int, known: Int): Int {
        val n = j.length; val u = FloatArray(n); var ea = 0.0
        for (k in 0 until n) { var s = 0f; for (z in 0 until c) s += a[(i + k) * c + z]; u[k] = s; ea += s * s }
        val lo = j.at - j.reach; val hi = minOf(bFrames, j.at + j.reach + n); if (hi - lo < n) throw JointFailed("short piece")
        val v = FloatArray(hi - lo); for (k in v.indices) { var s = 0f; for (z in 0 until c) s += b[(lo + k) * c + z]; v[k] = s }
        // Relative difference of the two versions at shift d.
        fun error(d: Int): Double { val o = d + j.reach; if (o < 0 || o + n > v.size) return 9.0; var e = 0.0; for (k in 0 until n) { val x = (u[k] - v[o + k]).toDouble(); e += x * x }; return e / (ea + 1e-12) }
        if (ea / n < 1e-9) { if (known != Int.MIN_VALUE && v.all { abs(it) < 1e-3f }) return known; throw JointFailed("silent joint") }
        if (known != Int.MIN_VALUE && error(known) < 1e-4) return known
        if (error(0) < 1e-4) return 0
        var best = Int.MIN_VALUE; var bestC = 0.0; var ev = 0.0; for (k in 0 until n) ev += v[k].toDouble() * v[k]
        for (o in 0..v.size - n) {
            var s = 0f; for (k in 0 until n) s += u[k] * v[o + k]
            val r = s / sqrt(ea * ev + 1e-20); if (r > bestC) { bestC = r; best = o - j.reach }
            if (o + n < v.size) ev += v[o + n].toDouble() * v[o + n] - v[o].toDouble() * v[o]
        }
        if (best == Int.MIN_VALUE || error(best) > 0.05) throw JointFailed("no match")
        return best
    }

    private companion object {
        const val PIECE_US = 12_000_000L
        /** Formats whose access units all last equally long and can be entered anywhere. */
        val CUTTABLE = setOf("audio/mp4a-latm", "audio/opus", "audio/3gpp", "audio/amr-wb")
    }
}
