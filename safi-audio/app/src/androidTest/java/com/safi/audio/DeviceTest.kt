package com.safi.audio

import android.Manifest
import android.media.*
import android.net.Uri
import android.os.Debug
import android.util.Log
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.safi.audio.data.*
import com.safi.audio.engine.*
import org.junit.Assert.*
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import kotlin.math.abs
import kotlin.math.log10

/** Checks on a real Android system what the desktop tests cannot: platform codecs, audio output, recording, long files. */
@RunWith(AndroidJUnit4::class)
class DeviceTest {
    @get:Rule val ui = createAndroidComposeRule<MainActivity>()
    private val inst = InstrumentationRegistry.getInstrumentation(); private lateinit var app: SafiApp; private lateinit var s: Studio

    @Before fun start() {
        app = inst.targetContext.applicationContext as SafiApp
        ui.activityRule.scenario.onActivity { a -> s = androidx.lifecycle.ViewModelProvider(a)[Studio::class.java]; a.getSharedPreferences("settings", 0).edit().putBoolean("asked", true).commit() }
    }
    private fun main(f: () -> Unit) = inst.runOnMainSync(f)
    private fun until(what: String, sec: Int = 120, c: () -> Boolean) {
        val end = System.nanoTime() + sec * 1_000_000_000L; var ok = false
        while (!ok) { main { ok = c() }; if (!ok) { Thread.sleep(40); if (System.nanoTime() > end) fail("timed out: $what; message=${s.message}") } }
    }
    private fun log(m: String) { Log.i("SAFITEST", m) }
    private fun import(f: File, sec: Int = 120) {
        main { s.message = null; s.close(); s.pick(Uri.fromFile(f)) }; until("probe ${f.name}") { s.pending != null || s.message != null }; assertNull(s.message)
        main { s.confirmImport() }; until("import ${f.name}", sec) { s.job.value == null && (s.timeline != null || s.message != null) }; assertNotNull("${f.name}: ${s.message}", s.timeline)
    }
    private fun export(spec: ExportSpec, name: String = "out.${spec.format}"): File { val o = File(app.cacheDir, name).apply { delete(); createNewFile() }; main { s.message = null; s.export(spec, Uri.fromFile(o)) }; until("export ${spec.format}") { s.job.value == null }; assertNotNull("${spec.format}: ${s.message}", s.liveExported); return File(app.cacheDir, "keep-$name").also { o.copyTo(it, true) } }
    private fun level(t: Timeline, from: Long = 0, n: Int = t.rate * 5): Double { val b = FloatArray(n * t.channels); t.read(from, b, n, 0); return 10 * log10(b.sumOf { it.toDouble() * it } / b.size + 1e-12) }

    @Test fun everyFormatSurvivesExportAndImport() {
        import(speechWav(File(app.cacheDir, "a.wav"), 8.0, 48000, 2)); val lv = level(s.timeline!!)
        val files = listOf(ExportSpec("wav", 48000, 24), ExportSpec("wav", 44100, 16), ExportSpec("flac", 48000, 24), ExportSpec("mp3", 48000, 16, 320), ExportSpec("mp3", 44100, 16, 128, 1), ExportSpec("ogg", 48000, 16, 192), ExportSpec("m4a", 48000, 16, 192), ExportSpec("m4a", 44100, 16, 96, 1), ExportSpec("aac", 48000, 16, 128)).mapIndexed { i, e -> e to export(e, "f$i.${e.format}") }
        for ((e, f) in files) {
            import(f); val t = s.timeline!!; val a = s.project!!.assets[0]; val sec = t.frames.toDouble() / t.rate; val d = level(t) - lv; log("${e.format} ${e.rate}/${e.kbps}: ${f.length()} bytes -> ${a.format} ${a.rate} Hz ${a.channels} ch ${a.bits} bit, %.3f s, level %+.2f dB".format(sec, d))
            assertEquals(e.format, 8.0, sec, 0.12); assertEquals(e.format, e.rate, a.rate); assertEquals(e.format, if (e.channels == 1) 1 else 2, a.channels); assertEquals(e.format, 0.0, d, 0.8)
        }
    }

    /** Encodes [wav] with a codec of the phone; null when it has none. */
    private fun encode(wav: File, out: File, mime: String, kbps: Int, container: Int, profile: Int? = null): File? {
        val pcm = wav.readBytes(); val h = java.nio.ByteBuffer.wrap(pcm).order(java.nio.ByteOrder.LITTLE_ENDIAN); val ch = h.getShort(22).toInt(); val rate = h.getInt(24); var at = 44; val info = MediaCodec.BufferInfo()
        val enc = try { MediaCodec.createEncoderByType(mime) } catch (e: Exception) { return null }
        try { enc.configure(MediaFormat.createAudioFormat(mime, rate, ch).apply { setInteger(MediaFormat.KEY_BIT_RATE, kbps * 1000); profile?.let { setInteger(MediaFormat.KEY_AAC_PROFILE, it) } }, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE) } catch (e: Exception) { enc.release(); return null }
        enc.start(); val mux = MediaMuxer(out.path, container); var track = -1; var fed = false
        while (true) {
            if (!fed) { val i = enc.dequeueInputBuffer(0); if (i >= 0) { val b = enc.getInputBuffer(i)!!; val n = minOf(b.capacity() / (2 * ch) * 2 * ch, pcm.size - at); val us = (at - 44L) / (2 * ch) * 1_000_000 / rate; if (n <= 0) { enc.queueInputBuffer(i, 0, 0, us, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fed = true } else { b.put(pcm, at, n); enc.queueInputBuffer(i, 0, n, us, 0); at += n } } }
            val o = enc.dequeueOutputBuffer(info, 2000)
            if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { track = mux.addTrack(enc.outputFormat); mux.start() } else if (o >= 0) { if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) mux.writeSampleData(track, enc.getOutputBuffer(o)!!, info); enc.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break }
        }
        mux.stop(); mux.release(); enc.stop(); enc.release(); return out
    }

    /** What version 1.0.0 did: one access unit in, wait, one out. Only the time matters here. */
    private fun oneByOne(f: File): Double {
        val t = System.nanoTime(); val ex = MediaExtractor().apply { setDataSource(f.path); selectTrack(0) }; val fmt = ex.getTrackFormat(0); val c = MediaCodec.createDecoderByType(fmt.getString(MediaFormat.KEY_MIME)!!); c.configure(fmt, null, null, 0); c.start(); val info = MediaCodec.BufferInfo(); var fed = false
        while (true) {
            if (!fed) { val i = c.dequeueInputBuffer(5000); if (i >= 0) { val n = ex.readSampleData(c.getInputBuffer(i)!!, 0); if (n < 0) { c.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fed = true } else { c.queueInputBuffer(i, 0, n, ex.sampleTime, 0); ex.advance() } } }
            val o = c.dequeueOutputBuffer(info, 5000); if (o >= 0) { c.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break }
        }
        c.stop(); c.release(); ex.release(); return (System.nanoTime() - t) / 1e9
    }

    /** The bundled decoders against the phone's own: the same sound, without the wait. */
    @Test fun bundledDecodersEqualThePhones() {
        val wav = speechWav(File(app.cacheDir, "par.wav"), 60.0, 48000, 2, noiseDb = -50.0); val lc = MediaCodecInfo.CodecProfileLevel.AACObjectLC; val he = MediaCodecInfo.CodecProfileLevel.AACObjectHE; val mp4 = MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4
        val files = listOf("aac-lc" to encode(wav, File(app.cacheDir, "lc.m4a"), "audio/mp4a-latm", 128, mp4, lc), "he-aac" to encode(wav, File(app.cacheDir, "he.m4a"), "audio/mp4a-latm", 48, mp4, he),
            "opus" to if (android.os.Build.VERSION.SDK_INT >= 29) encode(wav, File(app.cacheDir, "o.ogg"), "audio/opus", 64, MediaMuxer.OutputFormat.MUXER_OUTPUT_OGG) else null)
        assertNotNull(files[0].second)
        for ((name, f) in files) {
            if (f == null) { log("decoders: no $name encoder here"); continue }
            fun <T> timed(run: (java.io.FileDescriptor, Int) -> T): Pair<T, Double> = android.os.ParcelFileDescriptor.open(f, android.os.ParcelFileDescriptor.MODE_READ_ONLY).use { val t = System.nanoTime(); val r = run(it.fileDescriptor, it.fd); r to (System.nanoTime() - t) / 1e9 }
            val old = oneByOne(f); val pa = File(app.cacheDir, "phone.pcm"); val pb = File(app.cacheDir, "own.pcm")
            timed { d, _ -> PlatformDecoder(d, pa, 0, 0) { true }.decode() }; val (r, own) = timed { _, d -> Native.decodeFd(d, pb.path, 0, 0) { true } }; assertNotNull("$name not read by the engine", r)
            val a = PcmStore(pa); val b = PcmStore(pb); val c = r!!.split(';')[2].toInt(); val at = 48000 * 30
            fun err(lag: Int, n: Int, step: Int): Double { var e = 0.0; var p = 0.0; for (i in 0 until n step step) { val x = a.at((at + i) * c); val d = x - b.at((at + i + lag) * c); e += d * d; p += x * x }; return 10 * log10(p / (e + 1e-12)) }
            val lag = (-3000..3000).maxBy { err(it, 9600, 5) }; val snr = err(lag, 48000 * 20, 1)
            log("decoders $name: $r; 60 s took %.2f s in version 1.0.0's way, %.2f s now; frames ${a.samples / c} / ${b.samples / c}, shift $lag, %.0f dB alike".format(old, own, snr))
            assertTrue("$name $snr dB", snr > if (name == "he-aac") 15 else 35); assertTrue("$name shift $lag", abs(lag) < 2100); assertTrue("$name took $own s", own < 10); assertEquals(60.0, b.samples / c / 48000.0, 0.1)
        }
    }
    /** Samples of an engine store: 64 byte header, 16 or 24 bit. */
    private class PcmStore(f: File) { private val b = f.readBytes(); private val w = java.nio.ByteBuffer.wrap(b).order(java.nio.ByteOrder.LITTLE_ENDIAN).getInt(16) / 8; val samples = (b.size - 64) / w
        fun at(i: Int): Double { val p = 64 + i * w; return if (w == 2) ((b[p].toInt() and 255) or (b[p + 1].toInt() shl 8)) / 32768.0 else ((b[p].toInt() and 255) or ((b[p + 1].toInt() and 255) shl 8) or (b[p + 2].toInt() shl 16)) / 8388608.0 } }

    @Test fun audioIsExtractedFromVideo() {
        import(speechWav(File(app.cacheDir, "v.wav"), 4.0)); val m4a = export(ExportSpec("m4a", 48000, 16, 128)); val mp4 = File(app.cacheDir, "clip.mp4"); muxVideo(m4a, mp4)
        main { s.message = null; s.pick(Uri.fromFile(mp4)) }; until("probe video") { s.pending != null || s.message != null }; assertNull(s.message); assertTrue(s.pending!!.video); log("video: ${s.pending}"); main { s.dismissImport() }
        import(mp4); assertEquals(4.0, s.timeline!!.frames / 48000.0, 0.12)
        val bad = File(app.cacheDir, "broken.mp3").apply { writeBytes(ByteArray(5000) { (it * 7).toByte() }) }; main { s.message = null; s.pick(Uri.fromFile(bad)) }; until("broken") { s.message != null }; assertNull(s.pending); log("broken file: ${s.message}")
    }

    /** A few grey frames next to the audio track of [audio]. */
    private fun muxVideo(audio: File, out: File) {
        val fmt = MediaFormat.createVideoFormat("video/avc", 320, 240).apply { setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible); setInteger(MediaFormat.KEY_BIT_RATE, 200000); setInteger(MediaFormat.KEY_FRAME_RATE, 5); setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1) }
        val enc = MediaCodec.createEncoderByType("video/avc"); enc.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); enc.start(); val mux = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        val ex = MediaExtractor().apply { setDataSource(audio.path); selectTrack(0) }; val at = mux.addTrack(ex.getTrackFormat(0)); var vt = -1; var n = 0; val info = MediaCodec.BufferInfo()
        while (true) {
            if (n <= 20) { val i = enc.dequeueInputBuffer(10000); if (i >= 0) { if (n == 20) enc.queueInputBuffer(i, 0, 0, n * 200000L, MediaCodec.BUFFER_FLAG_END_OF_STREAM) else { val b = enc.getInputBuffer(i)!!; val k = minOf(b.capacity(), 320 * 240 * 3 / 2); b.put(ByteArray(k) { 110 }); enc.queueInputBuffer(i, 0, k, n * 200000L, 0) }; n++ } }
            val o = enc.dequeueOutputBuffer(info, 10000)
            if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { vt = mux.addTrack(enc.outputFormat); mux.start() } else if (o >= 0) { if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) mux.writeSampleData(vt, enc.getOutputBuffer(o)!!, info); enc.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break }
        }
        val b = java.nio.ByteBuffer.allocate(1 shl 16); while (true) { val k = ex.readSampleData(b, 0); if (k < 0) break; info.set(0, k, ex.sampleTime, MediaCodec.BUFFER_FLAG_KEY_FRAME); mux.writeSampleData(at, b, info); ex.advance() }
        mux.stop(); mux.release(); enc.release(); ex.release()
    }

    @Test fun smartCleaningPlaybackAndComparison() {
        import(speechWav(File(app.cacheDir, "c.wav"), 20.0, noiseDb = -34.0)); main { s.auto() }; until("auto") { s.preview != null && !s.previewing }
        log("ai: ${s.ai.value}; chosen: ${s.project!!.params.filterKeys { it.endsWith(".on") }}"); assertTrue(s.ai.value.toString(), s.ai.value is AiState.Ready)
        until("preview plays", 10) { s.player.state.value.playing && s.player.position.value > 4800 }
        main { s.apply() }; until("apply", 240) { s.job.value == null && s.project!!.processed }; assertFalse(s.project!!.stale)
        main { s.player.seek(0); s.player.setLoop(null); s.player.play() }; Thread.sleep(700); var last = -1L; var t0 = System.nanoTime(); val p0 = s.player.position.value
        repeat(20) { i -> main { s.player.setProcessed(i % 2 == 0) }; Thread.sleep(100); val p = s.player.position.value; assertTrue("position went back", p >= last); last = p }
        val played = (s.player.position.value - p0) / 48000.0; val wall = (System.nanoTime() - t0) / 1e9; log("A/B x20: played %.2f s in %.2f s".format(played, wall)); assertEquals(wall, played, 0.45)
        main { s.player.setLoop(48000L until 72000L); s.player.seek(48000) }; repeat(15) { Thread.sleep(100); val p = s.player.position.value; assertTrue("$p outside loop", p in 47000L..73000L) }
        main { s.player.setSpeed(1.5f) }; Thread.sleep(300); main { s.player.stop() }; assertFalse(s.player.state.value.playing)
    }

    @Test fun recordingIsSavedAndRecovered() {
        inst.uiAutomation.executeShellCommand("pm grant ${app.packageName} ${Manifest.permission.RECORD_AUDIO}").close(); Thread.sleep(500)
        main { s.message = null; s.close(); s.startRecording(false) }; until("recording", 15) { s.recorder.state.value.frames > 72000 || s.message != null }; assertNull(s.message)
        // The unfinished take is what a killed process would leave behind.
        val cut = File(app.cacheDir, "cut.pcm"); File(app.filesDir, "recording.pcm").copyTo(cut, true); val rec = Native.recoverStore(cut.path, File(app.cacheDir, "rec.pcm").path); log("recovered $rec frames"); assertTrue(rec > 24000)
        main { s.finishRecording(true) }; until("saved") { s.job.value == null && s.timeline != null }; assertTrue(s.timeline!!.frames >= 72000)
    }

    @Test fun longRecordingStaysWithinMemory() {
        // One hour, 48 kHz mono, written in blocks.
        val f = File(app.cacheDir, "long.wav"); val part = speechWav(File(app.cacheDir, "p.wav"), 30.0).readBytes(); val body = part.size - 44; val total = body * 120
        f.outputStream().buffered(1 shl 20).use { o -> val h = java.nio.ByteBuffer.wrap(part.copyOf(44)).order(java.nio.ByteOrder.LITTLE_ENDIAN); h.putInt(4, 36 + total); h.putInt(40, total); o.write(h.array()); repeat(120) { o.write(part, 44, body) } }
        var peak = 0L; val watch = kotlin.concurrent.thread { try { while (true) { peak = maxOf(peak, Debug.getPss()); Thread.sleep(300) } } catch (_: InterruptedException) {} }
        var t = System.nanoTime(); import(f, 300); val ti = (System.nanoTime() - t) / 1e9; f.delete()
        main { s.enable("nr", true); s.enable("loud", true) }; t = System.nanoTime(); main { s.apply() }; until("apply", 600) { s.job.value == null }; assertTrue("${s.message}", s.project!!.processed); val ta = (System.nanoTime() - t) / 1e9
        t = System.nanoTime(); main { s.select(48000L * 600 until 48000L * 1200); s.deleteSelection() }; until("edit") { s.timeline!!.frames == 48000L * 3000 }; val te = (System.nanoTime() - t) / 1e9
        watch.interrupt(); log("60 min: import+analysis %.0f s, noise reduction+loudness %.0f s, edit %.2f s, peak memory %d MB".format(ti, ta, te, peak / 1024)); assertTrue("$peak kB", peak < 700_000)
        main { s.delete(s.project!!.id) }; until("deleted") { s.project == null }
    }

    @Test fun everySectionOpens() {
        for (t in listOf("تنقية الصوت", "تحرير الصوت", "مشاريعي", "الإعدادات", "الرئيسية")) { ui.onAllNodesWithText(t).onLast().performClick(); ui.waitForIdle() }
        ui.onNodeWithText("تسجيل جديد").performClick(); ui.onNodeWithText("بدء التسجيل").assertIsDisplayed(); ui.onNodeWithContentDescription("إغلاق").performClick(); ui.waitForIdle()
        val pm = app.packageManager.getPackageInfo(app.packageName, android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions!!; assertFalse(pm.contains(Manifest.permission.INTERNET)); assertFalse(pm.contains(Manifest.permission.MANAGE_EXTERNAL_STORAGE))
    }
}
