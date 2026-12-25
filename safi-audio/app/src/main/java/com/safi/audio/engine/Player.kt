package com.safi.audio.engine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.Process
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class PlayerState(val playing: Boolean = false, val processed: Boolean = true, val speed: Float = 1f, val volume: Float = 1f, val loop: LongRange? = null, val matchDb: Float? = null)

/**
 * Pulls audio from a [Timeline] into an AudioTrack. Original and processed versions are read at the same position, so
 * switching between them mid-word is seamless.
 */
class Player(context: Context) {
    private val am = context.getSystemService(AudioManager::class.java)
    private val flow = MutableStateFlow(PlayerState())
    val state: StateFlow<PlayerState> = flow.asStateFlow()
    private val posFlow = MutableStateFlow(0L)
    /** Audible position in timeline frames. */
    val position: StateFlow<Long> = posFlow.asStateFlow()

    @Volatile private var source: Timeline? = null
    @Volatile private var seekTo = -1L
    private var worker: Worker? = null

    private val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(ATTRS).setOnAudioFocusChangeListener { if (it <= 0 && it != AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) pause() }.build()

    init {
        ContextCompat.registerReceiver(context, object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = pause() }, IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY), ContextCompat.RECEIVER_NOT_EXPORTED)
    }

    /** Replaces what is being played, keeping position and transport state when asked to. */
    @Synchronized fun setSource(t: Timeline?, keepPosition: Boolean = true, at: Long = 0) {
        val was = flow.value.playing
        stopWorker(); source = t
        val pos = (if (keepPosition) posFlow.value else at).coerceIn(0, t?.frames ?: 0)
        posFlow.value = pos
        flow.update { s -> s.copy(loop = s.loop?.takeIf { t != null && it.last < t.frames }) }
        if (was && t != null) play() else flow.update { it.copy(playing = false) }
    }

    @Synchronized fun play() {
        val t = source ?: return; if (t.frames == 0L) return
        stopWorker()
        if (am.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return
        if (posFlow.value >= t.frames - 1) posFlow.value = flow.value.loop?.first ?: 0
        flow.value.loop?.let { if (posFlow.value !in it) posFlow.value = it.first }
        flow.update { it.copy(playing = true) }
        worker = Worker(t, posFlow.value).also { it.start() }
    }

    @Synchronized fun pause() { stopWorker(); flow.update { it.copy(playing = false) }; am.abandonAudioFocusRequest(focus) }
    fun toggle() = if (flow.value.playing) pause() else play()
    fun stop() { pause(); posFlow.value = flow.value.loop?.first ?: 0 }

    fun seek(pos: Long) {
        val p = pos.coerceIn(0, source?.frames ?: 0)
        if (flow.value.playing) seekTo = p   // first, so that the player thread no longer reports the old place
        posFlow.value = p
    }
    fun skip(seconds: Int) { source?.let { seek(posFlow.value + seconds.toLong() * it.rate) } }
    fun setProcessed(v: Boolean) = flow.update { it.copy(processed = v) }
    fun setLoop(r: LongRange?) = flow.update { it.copy(loop = r?.takeIf { x -> x.last > x.first }) }
    fun setVolume(v: Float) = flow.update { it.copy(volume = v.coerceIn(0f, 1f)) }
    fun setSpeed(v: Float) = flow.update { it.copy(speed = v) }
    /** Gain applied to the original while comparing, so that "louder" is not mistaken for "better". */
    fun setMatch(db: Float?) = flow.update { it.copy(matchDb = db) }

    private fun stopWorker() { worker?.let { it.running = false; if (Thread.currentThread() !== it) it.join(1000) }; worker = null; seekTo = -1 }

    private inner class Worker(val t: Timeline, start: Long) : Thread("safi-player") {
        @Volatile var running = true
        private var pos = start

        override fun run() {
            Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)
            val mask = if (t.channels == 1) AudioFormat.CHANNEL_OUT_MONO else AudioFormat.CHANNEL_OUT_STEREO
            val min = AudioTrack.getMinBufferSize(t.rate, mask, AudioFormat.ENCODING_PCM_FLOAT).coerceAtLeast(1)
            val frameBytes = 4 * t.channels
            val track = try {
                AudioTrack.Builder().setAudioAttributes(ATTRS).setAudioFormat(AudioFormat.Builder().setSampleRate(t.rate).setChannelMask(mask).setEncoding(AudioFormat.ENCODING_PCM_FLOAT).build())
                    .setBufferSizeInBytes(maxOf(min, t.rate / 8 * frameBytes)).setTransferMode(AudioTrack.MODE_STREAM).build()
            } catch (e: Exception) { flow.update { it.copy(playing = false) }; return }
            val n = (t.rate / 100).coerceAtLeast(64); val a = FloatArray(n * t.channels); val b = FloatArray(n * t.channels)
            // (first track frame, timeline position) of each written block, to translate the hardware clock.
            val map = ArrayDeque<LongArray>(); var written = 0L; var last = flow.value; var speed = 1f; var ended = false; var headHi = 0L; var headLast = 0L; var drainBy = 0L
            try {
                track.play()
                while (running) {
                    val s = flow.value
                    val sk = seekTo
                    if (sk >= 0) { seekTo = -1; pos = sk; track.pause(); track.flush(); track.play(); map.clear(); written = 0; headHi = 0; headLast = 0; ended = false }
                    if (s.speed != speed) { speed = s.speed; runCatching { track.playbackParams = track.playbackParams.setSpeed(speed).setPitch(1f) } }
                    track.setVolume(s.volume)
                    val end = minOf(t.frames, s.loop?.let { it.last + 1 } ?: t.frames)
                    if (!ended) {
                        if (s.loop != null && pos >= end) pos = s.loop.first
                        val m = minOf(n.toLong(), end - pos).toInt()
                        if (m <= 0) { ended = true; track.stop(); drainBy = System.nanoTime() + ((t.rate / 8 * 3L) * 1_000_000_000L / t.rate / speed.coerceAtLeast(0.25f)).toLong() + 300_000_000L } else {
                            t.read(pos, a, m, if (s.processed) 1 else 0); gain(a, m, s)
                            if (last.processed != s.processed || last.matchDb != s.matchDb) {   // 10 ms cross-fade at an A/B switch
                                t.read(pos, b, m, if (last.processed) 1 else 0); gain(b, m, last)
                                for (i in 0 until m) { val g = (i + 1f) / m; for (c in 0 until t.channels) { val k = i * t.channels + c; a[k] = a[k] * g + b[k] * (1 - g) } }
                            }
                            last = s
                            map.addLast(longArrayOf(written, pos, m.toLong()))
                            val w = track.write(a, 0, m * t.channels, AudioTrack.WRITE_BLOCKING); if (w < 0) break
                            written += m; pos += m
                        }
                    } else sleep(10)
                    val h = track.playbackHeadPosition.toLong() and 0xFFFFFFFFL; if (h < headLast) headHi += 1L shl 32; headLast = h
                    val heard = headHi + h
                    while (map.size > 1 && heard >= map.first()[0] + map.first()[2]) map.removeFirst()
                    map.firstOrNull()?.let { m -> if (seekTo < 0) posFlow.value = m[1] + (heard - m[0]).coerceIn(0, m[2]) }
                    if (ended && (heard >= written || System.nanoTime() > drainBy)) { posFlow.value = t.frames; break }
                }
            } finally {
                runCatching { track.pause(); track.flush() }; track.release()
                if (running) { flow.update { it.copy(playing = false) }; am.abandonAudioFocusRequest(focus) }
            }
        }

        private fun gain(x: FloatArray, frames: Int, s: PlayerState) {
            val db = s.matchDb ?: return; if (s.processed) return
            val g = Math.pow(10.0, db / 20.0).toFloat(); for (i in 0 until frames * t.channels) x[i] = (x[i] * g).coerceIn(-1f, 1f)
        }
    }

    private companion object { val ATTRS: AudioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build() }
}
