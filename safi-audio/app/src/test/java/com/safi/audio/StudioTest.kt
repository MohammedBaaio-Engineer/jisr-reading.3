package com.safi.audio

import android.app.ActivityManager
import android.net.Uri
import android.os.Looper
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.*
import androidx.activity.ComponentActivity
import com.github.takahirom.roborazzi.captureRoboImage
import com.safi.audio.data.*
import com.safi.audio.engine.*
import com.safi.audio.ui.SafiTheme
import org.junit.After
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Drives the real app (screens, view model, storage) against the real native engine built for this computer. Needs -PhostEngine=<dir with libsafi.so>. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "ar-w411dp-h891dp-xxhdpi", application = SafiApp::class)
class StudioTest {
    @get:Rule val ui = createAndroidComposeRule<ComponentActivity>()
    private lateinit var app: SafiApp; private lateinit var s: Studio
    private val shots = File("build/shots").apply { mkdirs() }

    @Before fun start() {
        assumeTrue(System.getProperty("safi.engine") != null)
        app = RuntimeEnvironment.getApplication() as SafiApp
        shadowOf(app.getSystemService(ActivityManager::class.java)).setMemoryInfo(ActivityManager.MemoryInfo().apply { totalMem = 6_000_000_000; availMem = 3_000_000_000 })
        org.robolectric.shadows.ShadowStatFs.registerStats(app.filesDir.path, 20_000_000, 15_000_000, 15_000_000)
        s = Studio(app); ui.setContent { SafiTheme(s.settings) { Root(s) } }
    }
    @After fun stop() { if (::s.isInitialized) s.close() }

    private fun until(what: String, sec: Int = 15, c: () -> Boolean) {
        val end = System.nanoTime() + sec * 1_000_000_000L
        while (!c()) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(60)); Thread.sleep(15); if (System.nanoTime() > end) fail("timed out: $what; message=${s.message}") }
        ui.waitForIdle()
    }
    private fun shot(name: String) { ui.waitForIdle(); ui.onAllNodes(isRoot()).onLast().captureRoboImage(File(shots, "$name.png").path) }
    private fun wav(name: String = "محاضرة النحو.wav", sec: Double = 14.0, ch: Int = 1, rate: Int = 48000) = System.getProperty("safi.sample")?.takeIf { ch == 1 && rate == 48000 }?.let(::File) ?: speechWav(File(app.cacheDir, name), sec, rate, ch)
    private fun import(f: File, merge: Boolean = false) {
        s.pick(Uri.fromFile(f), merge); until("probe") { s.pending != null }
        s.confirmImport(); until("import") { s.job.value == null && s.project != null && s.timeline != null && s.overlay == Overlay.None }
    }
    private fun export(spec: ExportSpec): File { val o = File(app.cacheDir, "exported.${spec.format}").apply { delete(); createNewFile() }; s.export(spec, Uri.fromFile(o)); until("export") { s.job.value == null }; assertNotNull("export failed: ${s.message}", s.liveExported); return o }

    @Test fun `whole workflow from import to export`() {
        shot("01-home-empty")
        val f = wav(); val before = f.readBytes()
        s.pick(Uri.fromFile(f)); until("probe") { s.pending != null }
        assertEquals(48000, s.pending!!.rate); assertEquals("WAV", s.pending!!.format); shot("02-file-info")
        ui.onNodeWithText("استيراد وتحليل").performClick(); until("import") { s.job.value == null && s.timeline != null }
        assertEquals(Tab.Clean, s.tab); assertTrue(s.project!!.assets[0].analysis.isNotEmpty()); shot("03-clean")

        ui.onNodeWithText("تنقية ذكية تلقائية").performScrollTo().performClick(); until("auto preview") { s.preview != null && !s.previewing }
        assertTrue(s.project!!.params.isOn("ai") || s.project!!.params.isOn("nr")); s.player.pause(); shot("04-auto-preview")
        ui.onNodeWithText("تطبيق على الملف").performClick(); until("apply") { s.job.value == null && s.project!!.processed }
        val p = s.project!!; assertFalse(p.stale); assertEquals(p.frames, Native.pcmInfo(s.store.processed(p.id, p.assets[0])!!.path)[4]); s.message = null; shot("05-processed"); ui.onNodeWithText("إزالة الضوضاء").performScrollTo().performClick(); ui.onNodeWithText("تنقية الصوت بالذكاء الاصطناعي").performScrollTo().performClick(); shot("05b-modules")

        ui.onNodeWithText("متابعة إلى التحرير").performClick(); ui.waitForIdle(); assertEquals(Tab.Edit, s.tab)
        s.select(48000L until 48000L * 4); shot("06-editor"); ui.onNodeWithText("حذف الصمت").performScrollTo().performClick(); s.settings; Thread.sleep(400); shot("06b-silence"); ui.onNodeWithText("رجوع").performClick(); ui.onNodeWithText("المقاطع").performScrollTo().performClick(); shot("06c-clips"); s.tab = Tab.Home; ui.waitForIdle(); s.tab = Tab.Edit; ui.waitForIdle()
        val n = s.timeline!!.frames; ui.onNodeWithText("حذف").performScrollTo().performClick(); until("delete") { s.timeline!!.frames == n - 48000 * 3 }
        s.undo(); until("undo") { s.timeline!!.frames == n }; s.redo(); until("redo") { s.timeline!!.frames == n - 48000 * 3 }

        ui.onNodeWithContentDescription("تصدير").performClick(); ui.waitForIdle(); assertEquals(Overlay.Export, s.overlay); shot("07-export")
        val out = export(ExportSpec("wav", 48000, 24)); assertEquals((n - 48000 * 3) * 3, out.length() - 44, 200)
        val flac = export(ExportSpec("flac", 48000, 24)); assertTrue(flac.length() in 1000 until out.length()); val mp3 = export(ExportSpec("mp3", 48000, 16, 320)); assertEquals((n / 48000.0 - 3) * 40000, mp3.length().toDouble(), 4000.0); assertTrue(export(ExportSpec("ogg", 48000, 16, 192)).length() > 1000)
        assertArrayEquals("the source file must never change", before, f.readBytes())
    }
    private fun assertEquals(a: Long, b: Long, tol: Long) = assertTrue("$a vs $b", kotlin.math.abs(a - b) <= tol)

    @Test fun `projects survive restart, rename, duplicate and delete`() {
        import(wav()); s.set("nr.amount", 41f); s.enable("nr", true); s.select(1000L until 90000L); s.trim(); val id = s.project!!.id
        until("saved") { runCatching { s.store.load(id).let { it.params["nr.amount"] == 41f && it.cursor == 1 } }.getOrDefault(false) }
        s.close(); val again = Studio(app); s = again; until("list") { again.projects.isNotEmpty() }; again.open(id, Tab.Edit); until("open") { again.timeline != null }
        assertEquals(89000, again.timeline!!.frames); assertEquals(41f, again.project!!.params["nr.amount"]); again.undo(); until("undo") { again.timeline!!.frames > 89000 }
        again.rename(id, "درس 1"); until("rename") { again.projects.any { it.name == "درس 1" } }; again.duplicate(id); until("copy") { again.projects.size == 2 }
        again.delete(id); until("delete") { again.projects.size == 1 && again.project == null }; assertFalse(again.store.dir(id).exists())
    }

    @Test fun `every editing tool changes the length it should`() {
        import(wav()); val n = s.timeline!!.frames; fun len(x: Long, what: String) { until(what) { s.timeline!!.frames == x } }
        s.select(48000L until 96000L); s.copySelection(); s.player.seek(0); s.paste(); len(n + 48000, "paste"); s.select(0L until 48000L); s.duplicateSelection(); len(n + 96000, "duplicate"); s.cutSelection(); len(n + 48000, "cut")
        s.player.seek(20000); s.split(); assertTrue(s.project!!.clips.size >= 2); s.moveClip(0, 1); len(n + 48000, "move"); s.select(0L until 10000L); s.fadeIn(); s.fadeOut(); s.gainSelection(-6f); len(n + 48000, "fades")
        s.select(null); var r: List<LongRange> = emptyList(); val j = kotlinx.coroutines.runBlocking { s.findSilences(-32f, 300, 100) }; r = j; assertTrue("no pauses found", r.isNotEmpty()); s.deleteSilences(r); len(n + 48000 - r.sumOf { it.last - it.first + 1 }, "silence")
        s.restoreOriginal(); len(n, "original"); s.undo(); assertTrue(s.timeline!!.frames < n + 48000); s.goHistory(0); len(n, "history")
        import(wav("ثان.wav", 5.0, 2, 44100), true); assertEquals(2, s.project!!.assets.size); assertEquals(n + 5 * 48000, s.timeline!!.frames, 4); assertEquals(1, s.project!!.channels)
    }

    /** Waveform editor of a 14 s recording, its playhead at 7 s; density 3, so 1 dp is 3 px. */
    private fun editor(sel: LongRange?): SemanticsNodeInteraction { import(wav()); s.message = null; s.tab = Tab.Edit; s.select(sel); s.player.seek(48000L * 7); ui.waitForIdle(); return ui.onNodeWithContentDescription("محرر الموجة الصوتية") }
    private fun SemanticsNodeInteraction.drag(x: Float, y: Float, by: Float, steps: Int = 12) { performTouchInput { down(androidx.compose.ui.geometry.Offset(x, y)); repeat(steps) { moveBy(androidx.compose.ui.geometry.Offset(by / steps, 0f)) }; up() }; ui.waitForIdle() }

    @Test fun `the playhead follows the finger and leaves the selection alone`() {
        val sel = 48000L * 7 until 48000L * 10; val e = editor(sel); val b = e.fetchSemanticsNode().size; val perPx = s.timeline!!.frames.toFloat() / b.width; val head = 48000 * 7 / perPx; val tol = 48000 * 0.03f
        // It stands exactly on the start of the selection: by the knob, and by the line 15 dp beside it.
        e.drag(head + 10, 60f, 200f); assertEquals(48000 * 7 + 200 * perPx, s.player.position.value.toFloat(), tol); assertEquals(sel, s.selection); shot("06d-playhead")
        s.player.seek(48000L * 7); e.drag(head - 45, b.height / 2f, -150f); assertEquals(48000 * 7 - 150 * perPx, s.player.position.value.toFloat(), tol); assertEquals(sel, s.selection)
        // Anywhere along the ruler, far from it: comes to the finger.
        e.drag(100f, 40f, 90f); assertEquals(190 * perPx, s.player.position.value.toFloat(), tol); assertEquals(sel, s.selection)
        // The handle at the bottom moves the boundary and not the playhead.
        s.player.seek(48000L * 7); e.drag(head - 15, b.height - 40f, -120f); assertEquals(48000L * 7, s.player.position.value); assertEquals(48000 * 7 - 120 * perPx, s.selection!!.first.toFloat(), tol); assertEquals(sel.last, s.selection!!.last)
        // Elsewhere a drag selects and a tap places the playhead.
        e.drag(60f, b.height / 2f, 200f); assertEquals(60 * perPx, s.selection!!.first.toFloat(), tol); assertEquals(260 * perPx, s.selection!!.last.toFloat(), tol); assertEquals(48000L * 7, s.player.position.value)
        e.performTouchInput { click(androidx.compose.ui.geometry.Offset(b.width - 80f, b.height / 2f)) }; ui.waitForIdle(); assertEquals((b.width - 80) * perPx, s.player.position.value.toFloat(), tol); assertNull(s.selection)
        // The knob stays under the finger at every step, without lag or jumps.
        s.player.seek(48000L * 7); ui.waitForIdle(); e.performTouchInput { down(androidx.compose.ui.geometry.Offset(head, 60f)); moveBy(androidx.compose.ui.geometry.Offset(30f, 0f)) }; val p0 = s.player.position.value
        for (i in 1..40) { e.performTouchInput { moveBy(androidx.compose.ui.geometry.Offset(4f, 0f)) }; assertEquals(p0 + i * 4 * perPx, s.player.position.value.toFloat(), 4 * perPx) }; e.performTouchInput { up() }
        // The strip with the whole file moves it too as long as nothing is zoomed, and so does the waveform while cleaning.
        s.tab = Tab.Clean; ui.waitForIdle(); val m = ui.onAllNodesWithContentDescription("الموجة الصوتية").onFirst(); val mw = m.fetchSemanticsNode().size.width; m.drag(mw * 0.5f, 60f, mw * 0.25f); assertEquals(s.timeline!!.frames * 0.75f, s.player.position.value.toFloat(), 48000 * 0.1f)
    }

    @Test fun `at the side the zoomed view scrolls on under a resting finger`() {
        val e = editor(null); val b = e.fetchSemanticsNode().size; repeat(3) { ui.onNodeWithContentDescription("تكبير").performClick() }; ui.waitForIdle(); val before = s.player.position.value
        e.performTouchInput { down(androidx.compose.ui.geometry.Offset(b.width / 2f, 40f)); repeat(10) { moveBy(androidx.compose.ui.geometry.Offset((b.width / 2f - 12) / 10, 0f)) } }; val reached = s.player.position.value; assertTrue(reached > before)
        ui.mainClock.advanceTimeBy(1500); e.performTouchInput { advanceEventTime(1500); up() }; ui.waitForIdle(); assertTrue("$reached -> ${s.player.position.value}", s.player.position.value > reached + 4800)
    }

    @Test fun `cancelling leaves the project as it was`() {
        import(wav(sec = 60.0)); s.enable("nr", true); s.enable("rv", true); s.apply(); until("started") { (s.job.value?.progress ?: 0f) > 0.02f }; s.cancelJob(); until("cancelled") { s.job.value == null }
        assertFalse(s.project!!.processed); assertFalse(s.project!!.pending); assertEquals(listOf<String>(), s.store.dir(s.project!!.id).list()!!.filter { ".p1" in it })
    }

    @Test fun `ai and classic comparison, noise profile and settings change`() {
        import(wav()); s.select(0L until 15000L); s.captureProfile(); until("short profile refused") { s.message != null }; assertFalse(s.project!!.hasProfile)
        s.message = null; s.select(0L until 30000L); s.captureProfile(); until("profile") { s.project!!.hasProfile }; assertTrue(s.project!!.params.value("nr.profile") > 0.5f)
        s.compareEngines(); until("compare") { s.comparison != null && !s.previewing }; s.player.pause(); s.message = null; shot("08-compare"); assertTrue(s.comparison!!.second.report["noiseDrop"]!! > 3); s.chooseComparison(false); s.adoptComparison(); assertTrue(s.project!!.params.isOn("nr") && !s.project!!.params.isOn("ai"))
    }

    @Test fun `remaining screens, light theme and english`() {
        import(wav()); s.message = null; s.overlay = Overlay.Equalizer; s.set(Modules.eqPresets[1].values + ("eq.on" to 1f)); shot("09-equalizer"); s.set("eq.mode", 1f); s.set("peq2.on", 1f); shot("09b-parametric"); s.overlay = Overlay.None; s.tab = Tab.Projects; Thread.sleep(300); shot("10-projects"); s.tab = Tab.Settings; shot("11-settings")
        s.overlay = Overlay.Record; shot("12-record"); s.overlay = Overlay.None; s.tab = Tab.Home; Thread.sleep(300); s.settings.updateTheme(ThemeMode.Light); shot("13-home-light"); s.tab = Tab.Clean; shot("14-clean-light"); s.settings.updateLanguage(false); shot("15-clean-english"); s.settings.updateLanguage(true); s.tab = Tab.Edit; s.select(90000L until 220000L); shot("16-editor-light"); s.settings.updateTheme(ThemeMode.Dark)
    }

    @Test @Config(qualifiers = "ar-w1100dp-h760dp-land-xhdpi") fun `tablet layout`() { import(wav()); s.message = null; shot("20-tablet-clean"); s.tab = Tab.Edit; s.select(90000L until 220000L); shot("21-tablet-editor") }
    @Test @Config(qualifiers = "ar-w320dp-h534dp-xhdpi") fun `small phone`() { import(wav()); s.message = null; shot("22-small-clean"); s.tab = Tab.Edit; s.select(90000L until 220000L); shot("23-small-editor"); s.tab = Tab.Home; shot("24-small-home") }
}
