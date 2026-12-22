package com.safi.audio.engine

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import com.safi.audio.data.tr
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

sealed interface AiState {
    data object Idle : AiState
    data object Loading : AiState
    /** Measured on this device: seconds of audio processed per second. */
    data class Ready(val speed: Float) : AiState
    data class Unavailable(val reason: String) : AiState
}

/** Loads DeepFilterNet3 from the APK, and measures whether this device can run it at a useful speed. */
class AiModel(private val context: Context) {
    private val lock = Mutex()
    private val flow = MutableStateFlow<AiState>(AiState.Idle)
    val state: StateFlow<AiState> = flow
    private var threads = 0

    suspend fun ensure(threadCount: Int): AiState = lock.withLock {
        val now = flow.value
        if (now is AiState.Unavailable || (now is AiState.Ready && threads == threadCount)) return now
        flow.value = AiState.Loading
        val next = withContext(Dispatchers.Default) { load(threadCount) }
        threads = threadCount
        next.also { flow.value = it }
    }

    private fun load(threadCount: Int): AiState {
        val am = context.getSystemService(ActivityManager::class.java)
        val mem = ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        if (am.isLowRamDevice || mem.totalMem < 1_800_000_000L)
            return AiState.Unavailable(tr("ذاكرة هذا الجهاز لا تكفي لتشغيل نموذج الذكاء الاصطناعي. استخدم إزالة الضوضاء التقليدية بدلا منه.", "This device does not have enough memory for the AI model. Use classic noise reduction instead."))
        return try {
            fun asset(n: String) = context.assets.open("model/$n").use { it.readBytes() }
            Native.loadModel(asset("enc.onnx"), asset("erb_dec.onnx"), asset("df_dec.onnx"), threadCount)
            AiState.Ready(benchmark())
        } catch (e: Throwable) {
            AiState.Unavailable(tr("تعذر تشغيل نموذج الذكاء الاصطناعي على هذا الجهاز (${Build.SUPPORTED_ABIS.firstOrNull()}). استخدم إزالة الضوضاء التقليدية بدلا منه.", "The AI model cannot run on this device (${Build.SUPPORTED_ABIS.firstOrNull()}). Use classic noise reduction instead."))
        }
    }

    /** Times a real four-second render. */
    private fun benchmark(): Float {
        val dir = context.cacheDir; val src = java.io.File(dir, "bench.pcm").path; val out = java.io.File(dir, "bench.out").path; val an = java.io.File(dir, "bench.an").path
        val n = 48000 * 4; val rnd = java.util.Random(1)
        val h = Native.writerOpen(src, 48000, 1, 16, 16, 0, 0)
        Native.writerShorts(h, ShortArray(n) { (rnd.nextGaussian() * 700).toInt().toShort() }, n); Native.writerFinish(h)
        try {
            Native.analyse(src, an, null)
            val t = System.nanoTime(); Native.preview(src, 0, n.toLong(), out, "ai.on=1;ai.amount=60", an, null, null)
            return 4f / ((System.nanoTime() - t) / 1e9f)
        } finally { listOf(src, out, an).forEach { java.io.File(it).delete(); java.io.File("$it.pk").delete() } }
    }
}
