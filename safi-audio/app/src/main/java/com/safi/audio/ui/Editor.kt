package com.safi.audio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.*
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.safi.audio.Studio
import com.safi.audio.data.*
import com.safi.audio.engine.Timeline
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

private enum class Sheet { None, History, Clips, Silence, Gain }

@Composable
fun EditorScreen(studio: Studio, pickMerge: () -> Unit, pick: (PickRequest) -> Unit) {
    val p = studio.project; val t = studio.timeline
    if (p == null || t == null) { NoProject(tr("تحرير الصوت", "Edit audio"), tr("قص التسجيل، واحذف منه، وادمج مقاطعه بدقة أجزاء الثانية. الملف الأصلي لا يتغير.", "Trim, delete and merge with millisecond precision. The original file never changes."), studio, pick); return }
    LaunchedEffect(p.id) { studio.endPreview(true) }
    val st by studio.player.state.collectAsState(); val position = studio.player.position.collectAsState(); val pos = remember(position) { { position.value } }; val job by studio.job.collectAsState()
    val view = remember(p.id) { WaveView() }; var pan by remember { mutableStateOf(false) }; var sheet by remember { mutableStateOf(Sheet.None) }; val sel = studio.selection; val busy = job != null
    LaunchedEffect(view, st.playing) { if (st.playing) snapshotFlow { position.value }.collect(view::follow) }
    // While sound is playing it moves on only when the playhead is let go; otherwise every drag would stutter.
    val scrub = { f: Long, done: Boolean -> if (done || !studio.player.state.value.playing) studio.player.seek(f) }
    val seams = remember(p.clips) { p.clips.runningFold(0L) { a, c -> a + c.len }.drop(1).dropLast(1) }
    val shown = st.processed && p.processed

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val short = maxHeight < 560.dp; val narrow = maxWidth < 390.dp
        Column(Modifier.fillMaxSize()) {
            Column(if (short) Modifier.weight(1f).verticalScroll(rememberScrollState()) else Modifier.weight(1f)) {
                Column(Modifier.padding(horizontal = sidePad)) {
                    ProjectTitle(studio, p) {
                        IconAction(Icons.AutoMirrored.Rounded.Undo, tr("تراجع", "Undo"), studio::undo, enabled = p.cursor > 0 && !busy); IconAction(Icons.AutoMirrored.Rounded.Redo, tr("إعادة", "Redo"), studio::redo, enabled = p.cursor < p.history.lastIndex && !busy)
                        IconAction(Icons.Rounded.History, tr("سجل التعديلات", "Edit history"), { sheet = Sheet.History })
                    }
                }
                Ltr {
                    Overview(t, studio.revision, shown, view, pos, sel, scrub, Modifier.height(34.dp).padding(horizontal = 6.dp))
                    EditWave(t, studio.revision, shown, view, pos, sel, seams, pan, studio::select, scrub, if (short) Modifier.height(190.dp) else Modifier.weight(1f))
                    Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                        IconAction(Icons.Rounded.ZoomOut, tr("تصغير", "Zoom out"), { view.zoom(0.5) }); IconAction(Icons.Rounded.ZoomIn, tr("تكبير", "Zoom in"), { view.zoom(2.0, view.x(pos()).takeIf { it in 0f..view.width.toFloat() } ?: (view.width / 2f)) })
                        IconAction(Icons.Rounded.FitScreen, tr("عرض الملف كاملا", "Show the whole file"), view::all); IconAction(Icons.Rounded.CenterFocusStrong, tr("تكبير التحديد", "Zoom to selection"), { sel?.let { view.show(it.first, it.last + 1) } }, enabled = sel != null)
                        Spacer(Modifier.weight(1f))
                        IconAction(Icons.Rounded.PanTool, if (pan) tr("العودة إلى التحديد", "Back to selecting") else tr("تحريك الموجة بإصبع واحد", "Scroll with one finger"), { pan = !pan }, tint = if (pan) tone.processed else tone.soft)
                        IconAction(Icons.Rounded.Repeat, tr("تكرار المقطع المحدد", "Loop selection"), { studio.player.setLoop(if (st.loop != null) null else sel) }, enabled = sel != null || st.loop != null, tint = if (st.loop != null) tone.processed else tone.ink)
                    }
                    val fields: List<@Composable (Modifier) -> Unit> = listOf(
                        { m -> TimeField(tr("البداية", "Start"), sel?.first, t.rate, { v -> val e = sel?.let { it.last + 1 }?.takeIf { it > v } ?: t.frames; if (v < e) studio.select(v until e) else studio.say("البداية بعد نهاية الملف", "The start is past the end of the file") }, m) },
                        { m -> TimeField(tr("النهاية", "End"), sel?.let { it.last + 1 }, t.rate, { v -> val s = sel?.first?.takeIf { it < v } ?: 0; if (v > s) studio.select(s until v) }, m) },
                        { m -> TimeField(tr("المدة", "Duration"), sel?.let { it.last + 1 - it.first }, t.rate, { v -> val s = sel?.first ?: pos(); if (v > 0) studio.select(s until s + v) }, m) },
                        { m -> TimeField(tr("المؤشر", "Playhead"), position.value, t.rate, studio.player::seek, m) },
                    )
                    Column(Modifier.padding(horizontal = 12.dp).padding(bottom = 6.dp), Arrangement.spacedBy(8.dp)) { fields.chunked(if (narrow) 2 else 4).forEach { r -> Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { r.forEach { it(Modifier.weight(1f)) } } } }
                }
                Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 8.dp, vertical = 2.dp)) {
                    val s = sel != null && !busy; val e = !busy
                    Tool(Icons.Rounded.Crop, tr("اقتصاص", "Trim"), studio::trim, enabled = s); Tool(Icons.Rounded.Delete, tr("حذف", "Delete"), studio::deleteSelection, enabled = s, tint = if (s) tone.alert else tone.ink); Tool(Icons.Rounded.VerticalSplit, tr("تقسيم", "Split"), studio::split, enabled = e)
                    Tool(Icons.Rounded.ContentCopy, tr("نسخ", "Copy"), studio::copySelection, enabled = s); Tool(Icons.Rounded.ContentCut, tr("قص", "Cut"), studio::cutSelection, enabled = s); Tool(Icons.Rounded.ContentPaste, tr("لصق", "Paste"), studio::paste, enabled = e && studio.clipboard.isNotEmpty()); Tool(Icons.Rounded.ControlPointDuplicate, tr("تكرار", "Duplicate"), studio::duplicateSelection, enabled = s)
                    Tool(Icons.Rounded.LibraryAdd, tr("دمج ملف", "Merge file"), pickMerge, enabled = e); Tool(Icons.Rounded.ViewStream, tr("المقاطع", "Clips"), { sheet = Sheet.Clips }, enabled = e); Tool(Icons.AutoMirrored.Rounded.VolumeOff, tr("حذف الصمت", "Silence"), { sheet = Sheet.Silence }, enabled = e)
                    Tool(Icons.AutoMirrored.Rounded.TrendingUp, tr("ظهور تدريجي", "Fade in"), studio::fadeIn, enabled = s); Tool(Icons.AutoMirrored.Rounded.TrendingDown, tr("تلاشٍ", "Fade out"), studio::fadeOut, enabled = s); Tool(Icons.AutoMirrored.Rounded.VolumeUp, tr("المستوى", "Level"), { sheet = Sheet.Gain }, enabled = s)
                    Tool(Icons.Rounded.Fingerprint, tr("بصمة الضوضاء", "Noise profile"), studio::captureProfile, enabled = s); Tool(Icons.Rounded.SelectAll, tr("تحديد الكل", "Select all"), { studio.select(0 until t.frames) }, enabled = e); Tool(Icons.Rounded.Restore, tr("الأصل", "Original"), studio::restoreOriginal, enabled = e && p.clips != p.history.first().clips)
                }
            }
            Transport(studio, t, p.processed, short)
        }
    }
    when (sheet) {
        Sheet.None -> {}
        Sheet.History -> HistorySheet(p, { sheet = Sheet.None }, studio::goHistory)
        Sheet.Clips -> ClipSheet(studio, p, { sheet = Sheet.None })
        Sheet.Silence -> SilenceDialog(studio, t, { sheet = Sheet.None })
        Sheet.Gain -> { var db by remember { mutableFloatStateOf(0f) }; AlertDialog({ sheet = Sheet.None }, { TextButton({ studio.gainSelection(db); sheet = Sheet.None }, enabled = db != 0f) { Text(tr("تطبيق", "Apply"), color = tone.processed) } }, dismissButton = { TextButton({ sheet = Sheet.None }) { Text(tr("رجوع", "Back"), color = tone.soft) } }, containerColor = tone.panel, shape = RoundedCornerShape(8.dp),
            title = { Text(tr("مستوى الجزء المحدد", "Selection level"), style = MaterialTheme.typography.titleLarge) }, text = { Labelled(tr("التغيير", "Change"), "${if (db > 0) "+" else ""}${number(db, 1)} dB") { Fader(db, -24f..12f, { db = it }, tr("التغيير", "Change"), default = 0f, step = 0.5f) } }) }
    }
}

/** Whole-file strip with the visible window; drag to move through long recordings, or to move the playhead when everything is visible. */
@Composable
private fun Overview(t: Timeline, revision: Int, processed: Boolean, view: WaveView, pos: () -> Long, sel: LongRange?, scrub: (Long, Boolean) -> Unit, modifier: Modifier) = Box(modifier.fillMaxWidth()) {
    MiniWave(t, revision, processed, pos, Modifier.fillMaxSize()); val c = tone; var last by remember(t) { mutableLongStateOf(0L) }
    fun go(x: Float, width: Int, done: Boolean) { last = (x.coerceIn(0f, width.toFloat()) / width * t.frames).toLong(); if (view.whole) scrub(last, done) else { view.start = last - view.perPx * view.width / 2; view.clamp() } }
    Canvas(Modifier.fillMaxSize().pointerInput(t) { detectTapGestures { go(it.x, size.width, true) } }.pointerInput(t) { detectHorizontalDragGestures(onDragEnd = { if (view.whole) scrub(last, true) }) { ch, _ -> ch.consume(); go(ch.position.x, size.width, false) } }) {
        val k = size.width / t.frames.coerceAtLeast(1); sel?.let { drawRect(c.processed.copy(alpha = 0.3f), Offset(it.first * k, 0f), Size(((it.last - it.first) * k).coerceAtLeast(2f), size.height)) }
        val a = (view.start * k).toFloat(); val w = (view.perPx * view.width * k).toFloat().coerceIn(3f, size.width)
        drawRect(c.ground.copy(alpha = 0.65f), Offset.Zero, Size(a, size.height)); drawRect(c.ground.copy(alpha = 0.65f), Offset(a + w, 0f), Size((size.width - a - w).coerceAtLeast(0f), size.height))
        drawRect(c.soft, Offset(a, 0f), Size(w, size.height), style = androidx.compose.ui.graphics.drawscope.Stroke(1.dp.toPx())); drawRect(c.alert, Offset(pos() * k, 0f), Size(2.dp.toPx(), size.height))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Panel(title: String, onClose: () -> Unit, content: @Composable ColumnScope.() -> Unit) = ModalBottomSheet(onClose, containerColor = tone.panel, shape = RoundedCornerShape(topStart = 10.dp, topEnd = 10.dp)) {
    Column(Modifier.fillMaxWidth().padding(horizontal = sidePad).padding(bottom = 18.dp)) { Text(title, Modifier.padding(bottom = 10.dp), style = MaterialTheme.typography.titleLarge); content() }
}

@Composable
private fun HistorySheet(p: Project, onClose: () -> Unit, go: (Int) -> Unit) = Panel(tr("سجل التعديلات", "Edit history"), onClose) {
    LazyColumn { itemsIndexed(p.history) { i, e ->
        Row(Modifier.fillMaxWidth().clickable { go(i) }.heightIn(min = 50.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).background(if (i == p.cursor) tone.processed else tone.line)); Spacer(Modifier.width(14.dp))
            Text(tr(e.ar, e.en), Modifier.weight(1f), color = if (i > p.cursor) tone.faint else tone.ink); Num(timecode(EditOps.total(e.clips), p.rate, false), color = tone.faint)
        }
    } }
}

@Composable
private fun ClipSheet(studio: Studio, p: Project, onClose: () -> Unit) = Panel(tr("ترتيب المقاطع", "Arrange clips"), onClose) {
    var start = 0L; val starts = p.clips.map { c -> start.also { start += c.len } }
    LazyColumn(Modifier.weight(1f, false)) { itemsIndexed(p.clips) { i, c ->
        Row(Modifier.fillMaxWidth().clickable { studio.select(starts[i] until starts[i] + c.len); studio.player.seek(starts[i]) }.heightIn(min = 56.dp), verticalAlignment = Alignment.CenterVertically) {
            Num("${i + 1}", Modifier.width(28.dp), color = tone.faint); Column(Modifier.weight(1f)) { Text(p.asset(c.asset).name, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium); Num("${timecode(starts[i], p.rate)}  +${timecode(c.len, p.rate)}", color = tone.faint, style = MaterialTheme.typography.labelMedium) }
            IconAction(Icons.Rounded.ArrowUpward, tr("نقل إلى الأمام", "Move earlier"), { studio.moveClip(i, i - 1) }, enabled = i > 0); IconAction(Icons.Rounded.ArrowDownward, tr("نقل إلى الخلف", "Move later"), { studio.moveClip(i, i + 1) }, enabled = i < p.clips.lastIndex)
            IconAction(Icons.Rounded.Delete, tr("حذف المقطع", "Delete clip"), { studio.deleteClip(i) }, enabled = p.clips.size > 1, tint = tone.alert)
        }
        Rule()
    } }
    Secondary(tr("دمج المقاطع المتجاورة", "Join adjacent clips"), studio::joinClips, Modifier.fillMaxWidth().padding(top = 14.dp), Icons.Rounded.MergeType, p.clips.size > 1)
}

@Composable
private fun SilenceDialog(studio: Studio, t: Timeline, onClose: () -> Unit) {
    val a = studio.project?.assets?.first()?.analysis ?: emptyMap(); val guess = (((a["floorDb"] ?: -55f) + 8).coerceAtMost((a["speechDb"] ?: -20f) - 16)).coerceIn(-70f, -25f).roundToInt().toFloat()
    var th by remember { mutableFloatStateOf(guess) }; var min by remember { mutableFloatStateOf(700f) }; var keep by remember { mutableFloatStateOf(200f) }; var found by remember { mutableStateOf<List<LongRange>?>(null) }
    LaunchedEffect(th, min, keep) { found = null; delay(250); found = studio.findSilences(th, min.toInt(), keep.toInt()) }
    AlertDialog(onClose, { TextButton({ studio.deleteSilences(found!!); onClose() }, enabled = !found.isNullOrEmpty()) { Text(tr("حذف الصمت", "Remove silence"), color = if (found.isNullOrEmpty()) tone.faint else tone.processed) } }, dismissButton = { TextButton(onClose) { Text(tr("رجوع", "Back"), color = tone.soft) } }, containerColor = tone.panel, shape = RoundedCornerShape(8.dp),
        title = { Text(tr("حذف الصمت", "Remove silence"), style = MaterialTheme.typography.titleLarge) }, text = { Column(Modifier.verticalScroll(rememberScrollState())) {
            Text(if (studio.selection != null) tr("داخل الجزء المحدد", "Inside the selection") else tr("في الملف كاملا", "In the whole file"), style = MaterialTheme.typography.bodySmall, color = tone.faint)
            Labelled(tr("ما دونه يُعد صمتا", "Treat as silence below"), "${number(th)} dBFS") { Fader(th, -70f..-20f, { th = it }, tr("العتبة", "Threshold"), default = guess) }
            Labelled(tr("أقصر صمت يُحذف", "Shortest silence to remove"), "${number(min / 1000, 2)} s") { Fader(min, 200f..3000f, { min = it }, tr("أقصر صمت", "Shortest silence"), default = 700f, step = 50f) }
            Labelled(tr("ما يبقى من كل وقفة", "Keep from each pause"), "${number(keep / 1000, 2)} s") { Fader(keep, 50f..1000f, { keep = it }, tr("ما يبقى", "Keep"), default = 200f, step = 50f) }
            Text(when { found == null -> tr("يبحث…", "Searching…"); found!!.isEmpty() -> tr("لا يوجد صمت بهذه المواصفات", "No silence matches"); else -> tr("المواضع: ${found!!.size}، ومجموعها ${number(found!!.sumOf { it.last - it.first + 1 } / t.rate.toFloat(), 1)} ثانية", "${found!!.size} pauses, ${number(found!!.sumOf { it.last - it.first + 1 } / t.rate.toFloat(), 1)} seconds in total") }, Modifier.padding(top = 12.dp), style = MaterialTheme.typography.titleSmall)
        } })
}
