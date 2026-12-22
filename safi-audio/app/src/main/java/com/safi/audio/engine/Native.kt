package com.safi.audio.engine

/** Called from native worker threads. Return false to cancel the running operation. */
fun interface NativeProgress {
    fun onProgress(p: Float): Boolean
}

/** Direct bindings to the C++ engine (engine/jni/safi_jni.cpp). Prefer the typed wrappers in this package. */
object Native {
    init {
        System.loadLibrary("safi")
    }

    external fun runtimeVersion(): String
    external fun loadModel(enc: ByteArray, erb: ByteArray, df: ByteArray, threads: Int)
    external fun unloadModel()

    /** "FORMAT;rate;channels;bits" or null when the container needs the platform decoder. */
    external fun decodeFd(fd: Int, out: String, rate: Int, channels: Int, l: NativeProgress?): String?

    external fun writerOpen(path: String, srcRate: Int, srcCh: Int, bits: Int, sourceBits: Int, rate: Int, ch: Int): Long
    external fun writerShorts(h: Long, data: ShortArray, frames: Int)
    external fun writerFloats(h: Long, data: FloatArray, frames: Int)
    external fun writerFinish(h: Long): Long
    external fun writerAbort(h: Long)
    external fun recoverStore(input: String, out: String): Long

    /** rate, channels, stored bits, source bits, frames */
    external fun pcmInfo(path: String): LongArray

    external fun analyse(pcm: String, out: String, l: NativeProgress?): String
    external fun captureProfile(pcm: String, from: Long, to: Long, out: String)
    external fun autoSettings(analysis: String, ai: Boolean): String
    external fun render(input: String, out: String, tmp: String, params: String, analysis: String, profile: String?, guarded: Boolean, l: NativeProgress?): String
    external fun preview(input: String, from: Long, len: Long, out: String, params: String, analysis: String, profile: String?, l: NativeProgress?): String
    external fun eqCurve(params: String, rate: Int, hz: FloatArray, db: FloatArray)

    /** clips: asset, start, length, fadeIn, fadeOut per clip */
    external fun timelineCreate(rate: Int, ch: Int, ids: IntArray, originals: Array<String>, processed: Array<String?>, clips: LongArray, gains: FloatArray): Long
    external fun timelineFree(h: Long)
    external fun timelineFrames(h: Long): Long
    external fun timelineRead(h: Long, pos: Long, out: FloatArray, frames: Int, variant: Int)
    external fun timelinePeaks(h: Long, start: Double, framesPerCol: Double, cols: Int, variant: Int, out: ShortArray)
    external fun timelineSilences(h: Long, from: Long, to: Long, thresholdDb: Float, minMs: Int, keepMs: Int, variant: Int, l: NativeProgress?): LongArray

    external fun exportOpen(timeline: Long, format: String, rate: Int, bits: Int, kbps: Int, ch: Int, normalise: Boolean, lufs: Float, ceiling: Float, variant: Int, from: Long, to: Long, l: NativeProgress?): Long
    external fun exportEncode(h: Long, path: String, l: NativeProgress?)
    external fun exportRead(h: Long, out: ShortArray, frames: Int): Int
    external fun exportProgress(h: Long): Float
    external fun exportFree(h: Long)
}
