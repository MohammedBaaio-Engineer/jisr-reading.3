package com.safi.audio

import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.sin

/** Synthetic speech-like phrases (glottal pulses through formants, with pauses) plus steady noise, as 16-bit WAV. */
fun speechWav(out: File, seconds: Double = 14.0, rate: Int = 48000, channels: Int = 1, noiseDb: Double = -38.0, seed: Long = 3): File {
    val r = java.util.Random(seed); val n = (seconds * rate).toInt(); val x = DoubleArray(n); var t = 0.35 * rate
    while (t < n - rate * 0.4) {
        val syll = 2 + r.nextInt(4)
        repeat(syll) {
            val len = (rate * (0.11 + r.nextDouble() * 0.14)).toInt(); val f0 = 105 + r.nextDouble() * 50; val fm = doubleArrayOf(350 + r.nextDouble() * 400, 900 + r.nextDouble() * 1200, 2500 + r.nextDouble() * 500); val amp = 0.12 + r.nextDouble() * 0.16
            for (i in 0 until len) { val k = t.toInt() + i; if (k >= n) break; val env = sin(PI * i / len).pow(0.6); var s = 0.0; for (h in 1..30) { val f = h * f0; s += sin(2 * PI * f * i / rate) * fm.sumOf { c -> exp(-((f - c) / 140).pow(2)) } / 3 }; x[k] += amp * env * s }
            t += len * 1.05
        }
        t += rate * (0.25 + r.nextDouble() * 0.9)
    }
    val na = 10.0.pow(noiseDb / 20); val b = ByteBuffer.allocate(44 + n * 2 * channels).order(ByteOrder.LITTLE_ENDIAN)
    b.put("RIFF".toByteArray()).putInt(36 + n * 2 * channels).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(channels.toShort()).putInt(rate).putInt(rate * 2 * channels).putShort((2 * channels).toShort()).putShort(16).put("data".toByteArray()).putInt(n * 2 * channels)
    for (i in 0 until n) for (c in 0 until channels) b.putShort(((x[i] + r.nextGaussian() * na).coerceIn(-0.99, 0.99) * 32767).toInt().toShort())
    out.writeBytes(b.array()); return out
}
