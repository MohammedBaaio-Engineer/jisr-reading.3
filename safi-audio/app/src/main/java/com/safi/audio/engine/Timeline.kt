package com.safi.audio.engine

import com.safi.audio.data.Clip
import java.io.Closeable

/** Immutable, thread-safe view over a list of clips. Reads after [close] return silence. */
class Timeline private constructor(private var handle: Long, val rate: Int, val channels: Int, val frames: Long) : Closeable {
    private val lock = Any()

    fun read(pos: Long, out: FloatArray, frames: Int, variant: Int) = synchronized(lock) {
        if (handle != 0L) Native.timelineRead(handle, pos, out, frames, variant) else out.fill(0f)
    }

    fun peaks(start: Double, framesPerCol: Double, cols: Int, variant: Int): ShortArray {
        val out = ShortArray(cols * 2)
        synchronized(lock) { if (handle != 0L && cols > 0) Native.timelinePeaks(handle, start, framesPerCol, cols, variant, out) }
        return out
    }

    fun silences(from: Long, to: Long, thresholdDb: Float, minMs: Int, keepMs: Int, variant: Int): List<LongRange> =
        synchronized(lock) {
            if (handle == 0L) return emptyList()
            Native.timelineSilences(handle, from, to, thresholdDb, minMs, keepMs, variant, null)
        }.toList().chunked(2).map { (a, b) -> a until b }

    fun <T> withHandle(block: (Long) -> T): T = synchronized(lock) {
        check(handle != 0L) { "timeline closed" }
        block(handle)
    }

    override fun close() = synchronized(lock) {
        if (handle != 0L) Native.timelineFree(handle)
        handle = 0
    }

    companion object {
        /** assets: id to (original path, processed path or null) */
        fun create(rate: Int, channels: Int, assets: Map<Int, Pair<String, String?>>, clips: List<Clip>): Timeline {
            val ids = assets.keys.toIntArray()
            val h = Native.timelineCreate(
                rate, channels, ids,
                Array(ids.size) { assets.getValue(ids[it]).first },
                Array(ids.size) { assets.getValue(ids[it]).second },
                clips.flatMap { listOf(it.asset.toLong(), it.start, it.len, it.fadeIn, it.fadeOut) }.toLongArray(),
                FloatArray(clips.size) { clips[it].gainDb },
            )
            return Timeline(h, rate, channels, Native.timelineFrames(h))
        }
    }
}
