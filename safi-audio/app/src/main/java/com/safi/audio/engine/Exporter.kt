package com.safi.audio.engine

import android.content.Context
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaCodecList
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import com.safi.audio.data.tr
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CancellationException

data class ExportSpec(
    val format: String = "wav", val rate: Int = 48000, val bits: Int = 24, val kbps: Int = 320, val channels: Int = 0,
    val normalise: Boolean = false, val lufs: Float = -16f, val ceiling: Float = -1f, val processed: Boolean = true, val from: Long = 0, val to: Long = -1,
)

object Formats {
    val all = listOf("wav", "mp3", "m4a", "aac", "ogg", "flac")
    val mime = mapOf("wav" to "audio/x-wav", "mp3" to "audio/mpeg", "m4a" to "audio/mp4", "aac" to "audio/aac", "ogg" to "audio/ogg", "flac" to "audio/flac")

    fun rates(f: String): List<Int> = when (f) {
        "wav", "flac" -> listOf(16000, 22050, 32000, 44100, 48000, 88200, 96000)
        "mp3" -> listOf(16000, 22050, 24000, 32000, 44100, 48000)
        "ogg" -> listOf(16000, 22050, 32000, 44100, 48000)
        else -> listOf(16000, 22050, 32000, 44100, 48000)
    }
    fun depths(f: String) = when (f) { "wav" -> listOf(16, 24, 32); "flac" -> listOf(16, 24); else -> emptyList() }

    /** Bitrates the format allows at this sample rate. */
    fun bitrates(f: String, rate: Int, channels: Int): List<Int> = when (f) {
        "mp3" -> if (rate < 32000) listOf(32, 64, 96, 128, 160) else listOf(64, 96, 128, 192, 256, 320)
        "ogg" -> listOf(64, 96, 128, 160, 192, 256, 320, 400).filter { it <= 200 * channels }
        "m4a", "aac" -> listOf(48, 64, 96, 128, 192, 256, 320).filter { it * 1000 <= minOf(6 * rate * channels, aacMax()) }
        else -> emptyList()
    }

    private fun aacMax(): Int = runCatching {
        MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos.filter { it.isEncoder }.flatMap { i -> i.supportedTypes.filter { it.equals(MediaFormat.MIMETYPE_AUDIO_AAC, true) }.map { i.getCapabilitiesForType(it).audioCapabilities.bitrateRange.upper } }.maxOrNull()
    }.getOrNull() ?: 320_000

    /** Estimated size in bytes. FLAC depends on content, so it is a typical figure. */
    fun estimate(s: ExportSpec, seconds: Double, projectChannels: Int): Long {
        val ch = if (s.channels > 0) s.channels else projectChannels
        return when (s.format) {
            "wav" -> (seconds * s.rate * ch * s.bits / 8).toLong() + 80
            "flac" -> (seconds * s.rate * ch * s.bits / 8 * if (s.bits == 16) 0.5 else 0.62).toLong()
            else -> (seconds * s.kbps * 125).toLong()
        }
    }
}

/** Renders a timeline to a file in the app's cache, then copies the finished file to the user's destination. */
class Exporter(private val context: Context) {
    fun export(t: Timeline, spec: ExportSpec, progress: NativeProgress): File {
        val dir = File(context.cacheDir, "export").apply { mkdirs() }; dir.listFiles()?.forEach { it.delete() }
        val out = File(dir, "out.${spec.format}")
        val h = t.withHandle { Native.exportOpen(it, spec.format, spec.rate, spec.bits, spec.kbps, spec.channels, spec.normalise, spec.lufs, spec.ceiling, if (spec.processed) 1 else 0, spec.from, spec.to) { p -> progress.onProgress(p * 0.3f) } }
        try {
            val sub = NativeProgress { p -> progress.onProgress(0.3f + p * 0.65f) }
            if (spec.format == "m4a" || spec.format == "aac") aac(h, spec, if (spec.channels > 0) spec.channels else t.channels, out, sub) else Native.exportEncode(h, out.path, sub)
            return out
        } catch (e: Throwable) { out.delete(); throw e } finally { Native.exportFree(h) }
    }

    fun deliver(file: File, to: Uri, progress: NativeProgress) {
        val total = file.length().coerceAtLeast(1); var done = 0L
        context.contentResolver.openFileDescriptor(to, "rwt").use { pfd ->
            pfd ?: throw IOException(tr("تعذر الكتابة في المجلد المحدد", "Cannot write to the chosen folder"))
            FileOutputStream(pfd.fileDescriptor).use { o -> file.inputStream().use { i ->
                val b = ByteArray(1 shl 16); while (true) { val n = i.read(b); if (n < 0) break; o.write(b, 0, n); done += n; if (!progress.onProgress(0.95f + 0.05f * done / total)) throw CancellationException() } } }
        }
        file.delete()
    }

    private fun aac(h: Long, s: ExportSpec, ch: Int, out: File, progress: NativeProgress) {
        val fmt = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, s.rate, ch).apply {
            setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC); setInteger(MediaFormat.KEY_BIT_RATE, s.kbps * 1000); setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 1 shl 15)
        }
        val codec = try { MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC) } catch (e: IOException) { throw IOException(tr("لا يتوفر مرمّز AAC على هذا الجهاز", "No AAC encoder on this device"), e) }
        val muxer = if (s.format == "m4a") MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4) else null
        val adts = if (muxer == null) BufferedOutputStream(FileOutputStream(out)) else null
        var track = -1; var muxing = false
        try {
            codec.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); codec.start()
            val info = MediaCodec.BufferInfo(); val pcm = ShortArray(2048 * ch); var frames = 0L; var eos = false; val head = ByteArray(7)
            val rateIx = listOf(96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000).indexOf(s.rate)
            while (true) {
                if (!eos) {
                    val i = codec.dequeueInputBuffer(5000)
                    if (i >= 0) {
                        val b: ByteBuffer = codec.getInputBuffer(i)!!; b.clear(); b.order(ByteOrder.LITTLE_ENDIAN)
                        val n = Native.exportRead(h, pcm, minOf(2048, b.capacity() / 2 / ch)); val us = frames * 1_000_000L / s.rate
                        if (n < 0) { codec.queueInputBuffer(i, 0, 0, us, MediaCodec.BUFFER_FLAG_END_OF_STREAM); eos = true } else { b.asShortBuffer().put(pcm, 0, n * ch); codec.queueInputBuffer(i, 0, n * ch * 2, us, 0); frames += n }
                    }
                }
                val o = codec.dequeueOutputBuffer(info, 5000)
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { muxer?.let { track = it.addTrack(codec.outputFormat); it.start(); muxing = true } } else if (o >= 0) {
                    if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
                        val b = codec.getOutputBuffer(o)!!; b.position(info.offset); b.limit(info.offset + info.size)
                        if (muxer != null) muxer.writeSampleData(track, b, info) else {
                            val len = info.size + 7
                            head[0] = -1; head[1] = 0xF1.toByte(); head[2] = ((1 shl 6) or (rateIx shl 2) or (ch shr 2)).toByte(); head[3] = (((ch and 3) shl 6) or (len shr 11)).toByte(); head[4] = (len shr 3).toByte(); head[5] = (((len and 7) shl 5) or 0x1F).toByte(); head[6] = 0xFC.toByte()
                            val d = ByteArray(info.size); b.get(d); adts!!.write(head); adts.write(d)
                        }
                    }
                    codec.releaseOutputBuffer(o, false)
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
                }
                if (!progress.onProgress(Native.exportProgress(h))) throw CancellationException()
            }
            if (muxing) { muxing = false; muxer!!.stop() }
        } catch (e: MediaCodec.CodecException) {
            throw IOException(tr("مرمّز AAC في هذا الجهاز لا يدعم هذه الإعدادات", "This device's AAC encoder does not support these settings"), e)
        } finally {
            runCatching { codec.stop() }; codec.release(); if (muxing) runCatching { muxer?.stop() }; muxer?.release(); adts?.close()
        }
    }
}
