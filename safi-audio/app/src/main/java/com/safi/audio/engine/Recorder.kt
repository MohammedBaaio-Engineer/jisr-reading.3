package com.safi.audio.engine

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Process
import com.safi.audio.data.tr
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.io.File
import java.io.IOException
import kotlin.math.abs

data class RecorderState(val active: Boolean = false, val paused: Boolean = false, val frames: Long = 0, val peak: Float = 0f, val clipped: Boolean = false, val levels: List<Float> = emptyList(), val error: String? = null)

/** 48 kHz microphone recorder writing straight to disk; an interrupted take stays recoverable. */
class Recorder {
    private val flow = MutableStateFlow(RecorderState())
    val state: StateFlow<RecorderState> = flow
    @Volatile private var running = false
    @Volatile private var paused = false
    private var thread: Thread? = null
    var channels = 1; private set
    val rate = 48000

    @SuppressLint("MissingPermission")
    fun start(out: File, stereo: Boolean) {
        check(!running); channels = if (stereo) 2 else 1
        val mask = if (stereo) AudioFormat.CHANNEL_IN_STEREO else AudioFormat.CHANNEL_IN_MONO
        val min = AudioRecord.getMinBufferSize(rate, mask, AudioFormat.ENCODING_PCM_FLOAT)
        if (min <= 0) throw IOException(tr("الميكروفون لا يدعم هذا الإعداد", "The microphone does not support this setting"))
        val rec = AudioRecord(MediaRecorder.AudioSource.MIC, rate, mask, AudioFormat.ENCODING_PCM_FLOAT, maxOf(min * 2, rate / 2 * 4 * channels))
        if (rec.state != AudioRecord.STATE_INITIALIZED) { rec.release(); throw IOException(tr("الميكروفون مستخدم من تطبيق آخر", "The microphone is in use by another app")) }
        val w = Native.writerOpen(out.path, rate, channels, 24, 24, 0, 0)
        running = true; paused = false; flow.value = RecorderState(active = true)
        thread = Thread({
            Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)
            val n = rate / 20; val buf = FloatArray(n * channels); var err: String? = null
            try {
                rec.startRecording(); var total = 0L; val levels = ArrayDeque<Float>()
                while (running) {
                    val got = rec.read(buf, 0, buf.size, AudioRecord.READ_BLOCKING)
                    if (got < 0) { err = tr("توقف الميكروفون عن العمل", "The microphone stopped"); break }
                    var pk = 0f; for (i in 0 until got) pk = maxOf(pk, abs(buf[i]))
                    if (!paused) { Native.writerFloats(w, buf, got / channels); total += got / channels; levels.addLast(pk); if (levels.size > 160) levels.removeFirst() }
                    flow.value = flow.value.copy(paused = paused, frames = total, peak = pk, clipped = flow.value.clipped || (pk >= 0.999f && !paused), levels = levels.toList())
                }
            } catch (e: Exception) { err = e.message } finally {
                running = false; runCatching { rec.stop() }; rec.release()
                val ok = runCatching { Native.writerFinish(w) }.isSuccess
                flow.value = flow.value.copy(active = false, paused = false, error = err ?: if (ok) null else tr("تعذر حفظ التسجيل", "The recording could not be saved"))
            }
        }, "safi-recorder").also { it.start() }
    }

    fun setPaused(p: Boolean) { paused = p }

    /** Stops and waits until the file is complete. */
    fun stop(): Long { running = false; thread?.join(5000); thread = null; return flow.value.frames }
}
