package com.safi.audio

import android.app.Application
import android.net.Uri
import android.os.StatFs
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.safi.audio.data.*
import com.safi.audio.engine.*
import com.safi.audio.work.JobState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File
import java.util.concurrent.CancellationException

enum class Tab { Home, Clean, Edit, Projects, Settings }
enum class Overlay { None, Record, Export, Equalizer, Info, Compare }

/** A short stretch rendered with the current settings, playable as original/processed. */
class Preview(val from: Long, val seconds: Float, val timeline: Timeline, val report: Params, val labelAr: String, val labelEn: String)

/** Screen state and every user action. Audio work is delegated to the engine; edits are pure data changes. */
class Studio(app: Application) : AndroidViewModel(app) {
    private val safi = SafiApp.of(app)
    val settings get() = safi.settings
    val store get() = safi.store
    val player get() = safi.player
    val recorder get() = safi.recorder
    val ai: StateFlow<AiState> get() = safi.ai.state
    val job: StateFlow<JobState?> get() = safi.jobs.state

    var tab by mutableStateOf(Tab.Home)
    var overlay by mutableStateOf(Overlay.None)
    var message by mutableStateOf<String?>(null)
    var projects by mutableStateOf<List<ProjectSummary>>(emptyList()); private set
    var project by mutableStateOf<Project?>(null); private set
    var timeline by mutableStateOf<Timeline?>(null); private set
    /** Bumped whenever the audible timeline changes, to refresh waveforms. */
    var revision by mutableIntStateOf(0); private set

    var pending by mutableStateOf<MediaInfo?>(null); private set
    var pendingMerge by mutableStateOf(false); private set
    var selection by mutableStateOf<LongRange?>(null); private set
    var clipboard by mutableStateOf<List<Clip>>(emptyList()); private set
    var preview by mutableStateOf<Preview?>(null); private set
    var previewing by mutableStateOf(false); private set
    var liveExported by mutableStateOf<Uri?>(null)
    var comparison by mutableStateOf<Pair<Preview, Preview>?>(null); private set
    var compareAi by mutableStateOf(true); private set

    private val saveLock = Mutex()
    private var previewJob: Job? = null
    @Volatile private var previewStop = false
    private val cache: File get() = getApplication<Application>().cacheDir

    init {
        viewModelScope.launch {
            withContext(Dispatchers.IO) { runCatching { store.sweepSafely() }; recoverRecording() }
            refresh()
        }
    }

    private fun ProjectStore.sweepSafely() { if (!safi.jobs.busy) sweep() }

    fun refresh() = viewModelScope.launch { projects = withContext(Dispatchers.IO) { store.list() } }
    fun say(ar: String, en: String) { message = tr(ar, en) }
    fun cancelJob() = safi.jobs.cancel()

    private fun explain(e: Throwable): String {
        val m = e.message.orEmpty()
        return when {
            m.contains("no space", true) || m.contains("ENOSPC") -> tr("لا توجد مساحة تخزين كافية. احذف بعض المشاريع أو الملفات ثم أعد المحاولة.", "Not enough storage. Delete some projects or files and try again.")
            m.contains("memory", true) || e is OutOfMemoryError -> tr("ذاكرة الجهاز لا تكفي لهذه العملية. أغلق التطبيقات الأخرى ثم أعد المحاولة.", "Not enough memory. Close other apps and try again.")
            m.contains("selection too short") -> tr("المقطع المحدد قصير جدا. حدد نصف ثانية على الأقل من الضوضاء.", "The selection is too short. Select at least half a second of noise.")
            m.contains("do not support") || m.contains("does not support these") -> tr("هذه الصيغة لا تدعم الإعدادات المختارة. غيّر معدل العينات أو معدل البت.", "This format does not support the chosen settings. Change the sample rate or bitrate.")
            m.any { it in '\u0600'..'\u06FF' } || e is java.io.IOException && m.isNotBlank() -> m
            e is SecurityException -> tr("لا يملك التطبيق إذن قراءة هذا الملف. اختره مرة أخرى.", "The app no longer has access to this file. Pick it again.")
            else -> tr("تعذر إكمال العملية. ملفك الأصلي لم يتغير.", "The operation could not be completed. Your original file is unchanged.")
        }
    }
    private fun finish(e: Throwable?) { if (e is CancellationException) say("أُلغيت العملية، ولم يتغير الملف الأصلي", "Cancelled. The original is unchanged") else if (e != null) message = explain(e) }

    private fun needSpace(bytes: Long) {
        val free = StatFs(getApplication<Application>().filesDir.path).availableBytes
        if (free < bytes + 64_000_000) throw java.io.IOException("no space left on device")
    }

    // ------------------------------------------------------------------ project state

    private fun update(p: Project, rebuild: Boolean = false) {
        val q = p.copy(modified = System.currentTimeMillis()); project = q
        if (rebuild) rebuild(q)
        viewModelScope.launch(Dispatchers.IO) { saveLock.withLock { project?.takeIf { it.id == q.id }?.let { runCatching { store.save(it) } } } }
    }

    private fun build(p: Project) = Timeline.create(p.rate, p.channels, p.assets.associate { it.id to (store.original(p.id, it.id).path to store.processed(p.id, it)?.path) }, p.clips)

    private val thumbs = java.util.concurrent.ConcurrentHashMap<String, ShortArray>()
    /** Small waveform for project lists, scaled to its own peak. */
    suspend fun thumbnail(s: ProjectSummary): ShortArray = thumbs["${s.id}:${s.modified}"] ?: withContext(Dispatchers.IO) {
        runCatching {
            val p = store.load(s.id)
            build(p).use { t ->
                val n = 72; val x = t.peaks(0.0, t.frames.toDouble() / n, n, if (p.processed) 1 else 0); val m = x.maxOf { kotlin.math.abs(it.toInt()) }.coerceAtLeast(300)
                ShortArray(x.size) { (x[it] * 32000 / m).toShort() }
            }
        }.getOrDefault(ShortArray(0)).also { thumbs["${s.id}:${s.modified}"] = it }
    }

    private fun rebuild(p: Project) {
        val old = timeline; val t = if (p.clips.isEmpty()) null else runCatching { build(p) }.getOrElse { message = explain(it); null }
        endPreview(false)
        timeline = t; revision++
        player.setSource(t); old?.close()
        val n = t?.frames ?: 0
        selection = selection?.let { s -> if (s.first >= n) null else s.first..minOf(s.last, n - 1) }
        matchLevels(p)
    }

    private fun matchLevels(p: Project) {
        val r = p.assets.firstOrNull { it.processed > 0 }?.report
        player.setMatch(if (r != null && player.state.value.matchDb != null) r["lufsOut"]!! - r["lufsIn"]!! else null)
    }
    val levelMatched get() = player.state.value.matchDb != null
    fun toggleMatch() {
        val r = preview?.report ?: project?.assets?.firstOrNull { it.processed > 0 }?.report
        player.setMatch(if (player.state.value.matchDb == null && r != null) (r["lufsOut"] ?: 0f) - (r["lufsIn"] ?: 0f) else null)
    }

    fun open(id: String, go: Tab = Tab.Clean) = viewModelScope.launch {
        if (project?.id == id) { tab = go; return@launch }
        val p = withContext(Dispatchers.IO) { runCatching { store.load(id) } }.getOrElse { say("تعذر فتح المشروع لأن ملفاته تالفة", "The project files are damaged"); return@launch }
        close(); project = p; selection = null; rebuild(p); player.seek(0); player.setProcessed(p.processed); tab = go
        if (p.pending) say("توقفت المعالجة السابقة قبل اكتمالها. إعداداتك محفوظة، واضغط «تطبيق» لإعادتها.", "The last render was interrupted. Your settings are saved; press Apply to run it again.")
        prepareAi()
    }

    fun close() { player.pause(); endPreview(false); player.setSource(null, false); timeline?.close(); timeline = null; project = null; selection = null }

    fun rename(id: String, name: String) = viewModelScope.launch {
        if (name.isBlank()) return@launch
        if (project?.id == id) update(project!!.copy(name = name.trim())) else withContext(Dispatchers.IO) { store.save(store.load(id).copy(name = name.trim())) }
        delay(80); refresh()
    }
    fun delete(id: String) = viewModelScope.launch { if (project?.id == id) close(); withContext(Dispatchers.IO) { store.delete(id) }; refresh() }
    fun duplicate(id: String) {
        val src = projects.firstOrNull { it.id == id } ?: return
        safi.jobs.run(tr("نسخ المشروع", "Duplicating"), { needSpace(src.bytes); store.duplicate(id, tr("${src.name} (نسخة)", "${src.name} (copy)")) }) { finish(it); refresh() }
    }

    fun clearCache() = viewModelScope.launch {
        if (safi.jobs.busy) return@launch
        val freed = withContext(Dispatchers.IO) { withContext(Dispatchers.Main) { endPreview(true) }; val c = cache.walk().filter { it.isFile }.sumOf { it.length() }; cache.listFiles()?.forEach { it.deleteRecursively() }; c + store.sweep() }
        message = tr("أُفرغ ${bytes(freed)} من الملفات المؤقتة", "Freed ${bytes(freed)} of temporary files")
    }

    fun prepareAi() = viewModelScope.launch { safi.ai.ensure(settings.aiThreads) }

    // ------------------------------------------------------------------ import and recording

    /** Reads file details and shows them before anything is decoded. */
    fun pick(uri: Uri, merge: Boolean = false) = viewModelScope.launch {
        val info = withContext(Dispatchers.IO) { runCatching { safi.importer.probe(uri) } }.getOrElse { message = explain(it); return@launch }
        pending = info; pendingMerge = merge && project != null; overlay = Overlay.Info
    }
    fun dismissImport() { pending = null; overlay = Overlay.None }

    fun confirmImport() {
        val info = pending ?: return; overlay = Overlay.None; pending = null
        val into = project.takeIf { pendingMerge }
        val id = into?.id ?: store.newId(); val aid = (into?.assets?.maxOf { it.id } ?: -1) + 1; var result: Asset? = null; var ok = false
        player.pause()
        safi.jobs.run(tr("استيراد ${info.name}", "Importing ${info.name}"), {
            val ch = minOf(info.channels, 2)
            needSpace((info.seconds * info.rate * ch * (if (info.bits > 16) 4 else 3)).toLong())
            val f = store.original(id, aid)
            val im = safi.importer.decode(info.uri, f, into?.rate ?: 0, into?.channels ?: 0, part(0f, 0.7f, tr("فك الترميز", "Decoding")))
            result = analysed(id, aid, info.name, im.format.ifBlank { info.format }, im, info.size, part(0.7f, 1f, tr("تحليل التسجيل", "Analysing")))
            ok = true
        }) { e ->
            finish(e)
            if (ok) { if (into == null) created(id, info.name.substringBeforeLast('.'), result!!) else merged(into.id, result!!) } else if (into == null) store.delete(id) else { store.original(id, aid).delete(); store.analysis(id, aid).delete() }
        }
    }

    private fun analysed(id: String, aid: Int, name: String, format: String, im: Imported, size: Long, progress: NativeProgress): Asset {
        val f = store.original(id, aid); val i = Native.pcmInfo(f.path)
        val an = decodeParams(Native.analyse(f.path, store.analysis(id, aid).path, progress))
        return Asset(aid, name, format, im.rate, im.channels, im.bits, size, i[4], analysis = an)
    }

    private fun created(id: String, name: String, a: Asset) {
        val f = Native.pcmInfo(store.original(id, a.id).path); val now = System.currentTimeMillis()
        val p = Project(id, name, now, now, f[0].toInt(), f[1].toInt(), listOf(a), listOf(Edit("الملف الأصلي", "Original", listOf(Clip(a.id, 0, a.frames)))), 0, params = mapOf("nr.amount" to settings.nrAmount))
        close(); project = p; update(p, true); player.seek(0); player.setProcessed(false); tab = Tab.Clean; prepareAi(); viewModelScope.launch { delay(150); refresh() }
    }

    private fun merged(id: String, a: Asset) {
        val p = project?.takeIf { it.id == id } ?: return
        val clip = Clip(a.id, 0, a.frames)
        update(p.copy(assets = p.assets + a).edit("دمج ${a.name}", "Merge ${a.name}", p.clips + clip), true)
        selection = p.frames until p.frames + a.frames; tab = Tab.Edit
        say("أضيف الملف في نهاية المشروع", "Added to the end of the project")
    }

    private val recordFile get() = File(getApplication<Application>().filesDir, "recording.pcm")

    fun startRecording(stereo: Boolean) {
        player.pause()
        runCatching { needSpace(48000L * 3 * 60 * 10); com.safi.audio.work.JobService.start(getApplication(), true); recorder.start(recordFile, stereo) }.onFailure { message = explain(it) }
    }
    fun finishRecording(keep: Boolean) = viewModelScope.launch {
        val n = withContext(Dispatchers.IO) { recorder.stop() }
        overlay = Overlay.None
        if (!keep || n < recorder.rate / 5) { recordFile.delete(); File(recordFile.path + ".pk").delete(); if (keep) say("التسجيل قصير جدا", "The recording is too short"); return@launch }
        adoptRecording(recorder.channels)
    }
    private fun adoptRecording(ch: Int) {
        val id = store.newId(); val f = store.original(id, 0); var a: Asset? = null
        val name = tr("تسجيل ", "Recording ") + java.text.SimpleDateFormat("yyyy-MM-dd HH-mm", java.util.Locale.US).format(java.util.Date())
        safi.jobs.run(tr("حفظ التسجيل", "Saving recording"), {
            if (!recordFile.renameTo(f)) error("rename"); File(recordFile.path + ".pk").renameTo(File(f.path + ".pk"))
            a = analysed(id, 0, name, "PCM", Imported("PCM", 48000, ch, 24), f.length(), part(0f, 1f, tr("تحليل التسجيل", "Analysing")))
        }) { e -> finish(e); a?.let { created(id, name, it) } }
    }

    /** A take that was cut off by the system is rebuilt from what reached the disk. */
    private fun recoverRecording() {
        if (!recordFile.exists() || recorder.state.value.active) return
        runCatching {
            val id = store.newId(); val f = store.original(id, 0); val n = Native.recoverStore(recordFile.path, f.path)
            if (n > 24000) {
                val i = Native.pcmInfo(f.path); val a = analysed(id, 0, tr("تسجيل مستعاد", "Recovered recording"), "PCM", Imported("PCM", i[0].toInt(), i[1].toInt(), 24), f.length()) { true }
                val now = System.currentTimeMillis()
                store.save(Project(id, a.name, now, now, i[0].toInt(), i[1].toInt(), listOf(a), listOf(Edit("الملف الأصلي", "Original", listOf(Clip(0, 0, n)))), 0))
                message = tr("استُعيد تسجيل توقف قبل حفظه، وتجده في مشاريعي", "An interrupted recording was recovered. Find it in Projects")
            } else store.delete(id)
        }
        recordFile.delete(); File(recordFile.path + ".pk").delete()
    }

    // ------------------------------------------------------------------ restoration

    fun set(key: String, v: Float) { val p = project ?: return; if (p.params.value(key) == v) return; update(p.copy(params = p.params + (key to v))); schedulePreview() }
    fun set(values: Params) { val p = project ?: return; update(p.copy(params = p.params + values)); schedulePreview() }
    fun enable(id: String, on: Boolean) {
        val p = project ?: return
        if (id == "ai" && on) { (ai.value as? AiState.Unavailable)?.let { message = it.reason; return } }
        var q = p.params + ("$id.on" to if (on) 1f else 0f)
        // Running both denoisers at full depth over-processes speech; the newly chosen one takes over.
        if (id == "ai" && on && q.isOn("nr")) { q = q + ("nr.on" to 0f); say("أُوقفت إزالة الضوضاء التقليدية لتجنب المعالجة المزدوجة، ويمكنك تشغيلها يدويا", "Classic noise reduction was turned off to avoid double processing; you can turn it back on") }
        update(p.copy(params = q)); schedulePreview()
    }
    fun reset(m: ModuleSpec) { val p = project ?: return; val keys = m.controls.map { it.key } + if (m.id == "eq") Modules.eqKeys() - "eq.on" else emptyList(); update(p.copy(params = p.params - keys.toSet())); schedulePreview() }
    fun resetAll() { val p = project ?: return; update(p.copy(params = emptyMap(), why = emptyMap())); schedulePreview() }

    /** Analyses, switches on only the modules this recording needs, then renders a preview. */
    fun auto() = viewModelScope.launch {
        val p = project ?: return@launch
        val useAi = settings.quality == Quality.High && safi.ai.ensure(settings.aiThreads) is AiState.Ready
        val main = p.assets.maxBy { it.frames }
        val r = withContext(Dispatchers.Default) { runCatching { decodeParams(Native.autoSettings(store.analysis(p.id, main.id).path, useAi)) } }.getOrElse { message = explain(it); return@launch }
        val (why, params) = r.entries.partition { it.key.startsWith("why.") }.let { (a, b) -> a.associate { it.key.removePrefix("why.") to it.value } to b.associate { it.key to it.value } }
        update(p.copy(params = params, why = why + ("auto" to 1f)))
        startPreview()
    }

    fun captureProfile() {
        val p = project ?: return; val s = selection ?: return
        val (i, at) = EditOps.locate(p.clips, s.first); val c = p.clips[i]; val from = c.start + s.first - at; val to = minOf(c.end, c.start + s.last + 1 - at)
        viewModelScope.launch {
            val e = withContext(Dispatchers.Default) { runCatching { Native.captureProfile(store.original(p.id, c.asset).path, from, to, store.profile(p.id).path) } }.exceptionOrNull()
            if (e != null) { message = explain(e); return@launch }
            update(project!!.copy(hasProfile = true, params = project!!.params + mapOf("nr.on" to 1f, "nr.profile" to 1f)))
            say("التُقطت بصمة الضوضاء وستُستخدم مرجعا في إزالة الضوضاء", "Noise profile captured and set as the reference")
        }
    }

    /** Settings changed: refresh a preview that is already open, after a short pause. */
    private fun schedulePreview() { if (preview == null) return; previewJob?.cancel(); previewStop = true; previewJob = viewModelScope.launch { delay(350); renderPreview() } }
    fun startPreview() { previewJob?.cancel(); previewStop = true; previewJob = viewModelScope.launch { renderPreview() } }

    private val previewLock = Mutex()

    private suspend fun makePreview(p: Project, params: Params, tag: String, from: Long?, labelAr: String, labelEn: String): Preview {
        val pos = from ?: EditOps.locate(p.clips, player.position.value).let { (i, at) -> val c = p.clips[i]; c.asset * SHIFT + (c.start + (player.position.value - at)).coerceIn(0, p.asset(c.asset).frames) }
        val asset = p.asset((pos / SHIFT).toInt()); val len = minOf(asset.frames, p.rate * PREVIEW_SECONDS.toLong()); val start = (pos % SHIFT).coerceIn(0, asset.frames - len)
        val src = store.original(p.id, asset.id).path; val dir = File(cache, "preview").apply { mkdirs() }; val stamp = System.nanoTime()
        val a = File(dir, "$tag$stamp.o"); val b = File(dir, "$tag$stamp.p"); val an = store.analysis(p.id, asset.id).path
        return withContext(Dispatchers.Default) {
            val go = NativeProgress { !previewStop }
            Native.preview(src, start, len, a.path, "", an, null, go)
            val rep = decodeParams(Native.preview(src, start, len, b.path, params.encode(), an, if (p.hasProfile) store.profile(p.id).path else null, go))
            Preview(asset.id * SHIFT + start, len.toFloat() / p.rate, Timeline.create(p.rate, p.channels, mapOf(0 to (a.path to b.path)), listOf(Clip(0, 0, len))), rep, labelAr, labelEn).also { listOf(a, b).forEach { f -> f.delete(); File(f.path + ".pk").delete() } }
        }
    }

    private suspend fun renderPreview() = previewLock.withLock {
        val p = project ?: return@withLock
        previewStop = false; previewing = true
        try {
            if (p.params.isOn("ai")) { val s = safi.ai.ensure(settings.aiThreads); if (s is AiState.Unavailable) { message = s.reason; return@withLock } }
            val n = makePreview(p, p.params, "pv", preview?.from, "معاينة", "Preview")
            if (project?.id != p.id) { n.timeline.close(); return@withLock }
            val old = preview; preview = n
            player.setLoop(0 until n.timeline.frames)
            if (old == null) { player.setProcessed(true); player.setSource(n.timeline, false); player.play() } else player.setSource(n.timeline)
            old?.timeline?.close()
        } catch (e: CancellationException) { } catch (e: Exception) { message = explain(e) } finally { previewing = false }
    }

    /** Leaves preview mode and returns to the project at the matching position. */
    fun endPreview(restore: Boolean) {
        previewJob?.cancel(); previewStop = true
        val old = preview; val cmp = comparison
        if (old == null && cmp == null) return
        preview = null; comparison = null; player.pause(); player.setLoop(null)
        if (restore) { player.setSource(timeline, false, 0); old?.let { o -> timelineOf(o.from)?.let(player::seek) } }
        old?.timeline?.close(); cmp?.let { it.first.timeline.close(); it.second.timeline.close() }
    }
    private fun timelineOf(packed: Long): Long? { val p = project ?: return null; val a = (packed / SHIFT).toInt(); val f = packed % SHIFT; var at = 0L; for (c in p.clips) { if (c.asset == a && f in c.start until c.end) return at + f - c.start; at += c.len }; return null }

    /** Same passage, once through DeepFilterNet3 and once through the DSP denoiser. */
    fun compareEngines() = viewModelScope.launch {
        val p = project ?: return@launch
        if (safi.ai.ensure(settings.aiThreads) is AiState.Unavailable) { message = (ai.value as AiState.Unavailable).reason; return@launch }
        endPreview(true); previewStop = false; previewing = true; overlay = Overlay.Compare
        try {
            val dsp = makePreview(p, p.params + mapOf("ai.on" to 0f, "nr.on" to 1f), "d", null, "المعالجة التقليدية", "Classic DSP")
            val net = makePreview(p, p.params + mapOf("ai.on" to 1f, "nr.on" to 0f), "n", dsp.from, "الذكاء الاصطناعي", "AI")
            comparison = dsp to net; compareAi = true; player.setProcessed(true); player.setLoop(0 until net.timeline.frames); player.setSource(net.timeline, false); player.play()
        } catch (e: CancellationException) { overlay = Overlay.None } catch (e: Exception) { message = explain(e); overlay = Overlay.None } finally { previewing = false }
    }
    fun chooseComparison(ai: Boolean) { val c = comparison ?: return; if (compareAi != ai) { compareAi = ai; player.setSource(if (ai) c.second.timeline else c.first.timeline) } }
    fun adoptComparison() { val ai = compareAi; closeComparison(); set(mapOf("ai.on" to if (ai) 1f else 0f, "nr.on" to if (ai) 0f else 1f)) }
    fun closeComparison() { overlay = Overlay.None; endPreview(true) }

    /** Renders every recording of the project with the current settings into a new processed version. */
    fun apply() {
        val p = project ?: return
        if (p.params.isOn("ai")) (ai.value as? AiState.Unavailable)?.let { message = it.reason; return }
        endPreview(true); player.pause(); update(p.copy(pending = true))
        val done = ArrayList<Asset>(); val params = p.params
        safi.jobs.run(tr("معالجة ${p.name}", "Processing ${p.name}"), {
            if (params.isOn("ai")) safi.ai.ensure(settings.aiThreads).let { if (it is AiState.Unavailable) throw java.io.IOException(it.reason) }
            val total = p.assets.sumOf { it.frames }.toFloat(); var at = 0L
            needSpace(p.assets.sumOf { it.frames } * p.channels * 8)
            for (a in p.assets) {
                val v = a.processed + 1; val out = store.processed(p.id, a.id, v); val tmp = File(store.dir(p.id), "work.pcm")
                val rep = Native.render(store.original(p.id, a.id).path, out.path, tmp.path, params.encode(), store.analysis(p.id, a.id).path, if (p.hasProfile) store.profile(p.id).path else null, true, part(at / total, (at + a.frames) / total, a.name))
                done += a.copy(processed = v, report = decodeParams(rep)); at += a.frames
            }
        }) { e ->
            finish(e); val cur = project?.takeIf { it.id == p.id }
            if (e != null) { done.forEach { store.processed(p.id, it)?.let { f -> f.delete(); File(f.path + ".pk").delete() } }; cur?.let { update(it.copy(pending = false)) }; return@run }
            val base = cur ?: runCatching { store.load(p.id) }.getOrNull() ?: return@run
            val next = base.copy(assets = base.assets.map { a -> done.firstOrNull { it.id == a.id } ?: a }, applied = params, pending = false)
            if (cur != null) { update(next, true); player.setProcessed(true) } else store.save(next)
            base.assets.forEach { a -> store.processed(p.id, a)?.let { f -> f.delete(); File(f.path + ".pk").delete() } }
            val r = done.first().report; val loss = done.maxOf { it.report["speechLoss"] ?: 0f }
            when {
                loss > 6 -> say("المعالجة قوية وقد تؤثر في وضوح بعض الكلمات. قارن النسختين، وخفف الشدة إن لزم.", "Processing is strong and may affect some words. Compare both versions and lower the strength if needed.")
                (r["amountScale"] ?: 1f) < 0.99f -> say("خُففت الشدة تلقائيا إلى ${((r["amountScale"] ?: 1f) * 100).toInt()}٪ حفاظا على الكلام", "Strength was automatically reduced to ${((r["amountScale"] ?: 1f) * 100).toInt()}% to protect speech")
                else -> say("اكتملت المعالجة. بدّل بين الأصلي والمعالج للمقارنة.", "Done. Switch between original and processed to compare.")
            }
            refresh()
        }
    }

    // ------------------------------------------------------------------ editing

    fun select(r: LongRange?) { val n = timeline?.frames ?: 0; selection = r?.let { val a = it.first.coerceIn(0, n); val b = (it.last + 1).coerceIn(a, n); if (b - a < 2) null else a until b }; if (player.state.value.loop != null && preview == null) player.setLoop(selection) }
    private fun edit(ar: String, en: String, clips: List<Clip>, select: LongRange? = null, at: Long? = null) {
        val p = project ?: return
        if (clips.isEmpty() || EditOps.total(clips) == 0L) { say("لا يمكن حذف كامل التسجيل", "You cannot delete the whole recording"); return }
        player.setLoop(null); selection = select; update(p.edit(ar, en, clips), true); at?.let(player::seek)
    }
    private inline fun withSelection(f: (Project, Long, Long) -> Unit) { val p = project ?: return; val s = selection ?: run { say("حدد جزءا من الموجة أولا", "Select part of the waveform first"); return }; f(p, s.first, s.last + 1) }

    fun trim() = withSelection { p, a, b -> edit("قص الصوت", "Trim", EditOps.slice(p.clips, a, b), at = 0) }
    fun deleteSelection() = withSelection { p, a, b -> edit("حذف جزء", "Delete", EditOps.join(EditOps.delete(p.clips, a, b)), at = a) }
    fun copySelection() = withSelection { p, a, b -> clipboard = EditOps.slice(p.clips, a, b); say("نُسخ الجزء المحدد", "Copied") }
    fun cutSelection() = withSelection { p, a, b -> clipboard = EditOps.slice(p.clips, a, b); edit("قص إلى الحافظة", "Cut", EditOps.join(EditOps.delete(p.clips, a, b)), at = a) }
    fun paste() {
        val p = project ?: return; val c = clipboard.filter { k -> p.assets.any { it.id == k.asset } }
        if (c.isEmpty()) { say("الحافظة فارغة", "The clipboard is empty"); return }
        val at = player.position.value; edit("لصق", "Paste", EditOps.insert(p.clips, at, c), at until at + EditOps.total(c), at)
    }
    fun duplicateSelection() = withSelection { p, a, b -> edit("تكرار مقطع", "Duplicate", EditOps.insert(p.clips, b, EditOps.slice(p.clips, a, b)), b until b + (b - a), b) }
    fun split() { val p = project ?: return; val at = player.position.value; val c = EditOps.split(p.clips, at); if (c.size == p.clips.size) say("ضع المؤشر داخل مقطع أولا", "Place the playhead inside a clip first") else edit("تقسيم", "Split", c, at = at) }
    fun fadeIn() = withSelection { p, a, b -> edit("تلاشي البداية", "Fade in", EditOps.fadeIn(p.clips, a, b), a until b, a) }
    fun fadeOut() = withSelection { p, a, b -> edit("تلاشي النهاية", "Fade out", EditOps.fadeOut(p.clips, a, b), a until b, a) }
    fun gainSelection(db: Float) = withSelection { p, a, b -> edit("تغيير المستوى", "Change level", EditOps.gain(p.clips, a, b, db), a until b, a) }
    fun moveClip(i: Int, to: Int) { val p = project ?: return; if (to !in p.clips.indices) return; val c = EditOps.move(p.clips, i, to); edit("نقل مقطع", "Move clip", c, at = c.take(to).sumOf { it.len }) }
    fun deleteClip(i: Int) { val p = project ?: return; edit("حذف مقطع", "Delete clip", p.clips.filterIndexed { k, _ -> k != i }) }
    fun joinClips() { val p = project ?: return; val j = EditOps.join(p.clips); if (j.size == p.clips.size) say("لا توجد مقاطع متجاورة قابلة للدمج. المقاطع تُصدّر متصلة في كل الأحوال.", "No adjacent clips can be merged. Clips are always exported as one continuous file.") else edit("دمج المقاطع", "Join clips", j) }

    /** Finds pauses inside the selection (or the whole project) without changing anything yet. */
    suspend fun findSilences(thresholdDb: Float, minMs: Int, keepMs: Int): List<LongRange> {
        val p = project ?: return emptyList(); val s = selection
        return withContext(Dispatchers.Default) { runCatching { build(p).use { t -> t.silences(s?.first ?: 0, (s?.last ?: (t.frames - 1)) + 1, thresholdDb, minMs, keepMs, if (p.processed) 1 else 0) } }.getOrDefault(emptyList()) }
    }
    fun deleteSilences(r: List<LongRange>) { val p = project ?: return; if (r.isNotEmpty()) edit("حذف الصمت (${r.size})", "Remove silence (${r.size})", EditOps.deleteAll(p.clips, r)) }

    fun goHistory(i: Int) { val p = project ?: return; if (i in p.history.indices && i != p.cursor) update(p.copy(cursor = i), true) }
    fun undo() { project?.let { goHistory(it.cursor - 1) } }
    fun redo() { project?.let { goHistory(it.cursor + 1) } }
    /** Appends the untouched recording as a new history step, so even this can be undone. */
    fun restoreOriginal() { val p = project ?: return; edit("العودة إلى الأصل", "Back to original", p.history.first().clips, at = 0) }

    // ------------------------------------------------------------------ export

    fun export(spec: ExportSpec, to: Uri) {
        val p = project ?: return; endPreview(true); player.pause(); liveExported = null
        safi.jobs.run(tr("تصدير ${p.name}", "Exporting ${p.name}"), {
            needSpace(Formats.estimate(spec, p.frames.toDouble() / p.rate, p.channels))
            build(p).use { t -> val f = safi.exporter.export(t, spec, part(0f, 1f, spec.format.uppercase())); safi.exporter.deliver(f, to, part(0f, 1f, tr("حفظ الملف", "Saving"))) }
        }) { e ->
            if (e != null) runCatching { android.provider.DocumentsContract.deleteDocument(getApplication<Application>().contentResolver, to) }
            finish(e); if (e == null) { liveExported = to; say("حُفظ الملف بنجاح", "File saved") }
        }
    }

    companion object {
        const val PREVIEW_SECONDS = 12
        private const val SHIFT = 1L shl 44   // packs (asset, frame) into one number
        fun bytes(b: Long): String = when { b >= 1L shl 30 -> "%.2f GB".format(java.util.Locale.US, b / 1073741824.0); b >= 1L shl 20 -> "%.1f MB".format(java.util.Locale.US, b / 1048576.0); else -> "%.0f KB".format(java.util.Locale.US, b / 1024.0) }
    }
}
