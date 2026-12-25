package com.safi.audio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.safi.audio.data.tr
import com.safi.audio.engine.Timeline
import kotlin.math.abs
import kotlin.math.pow

/** Visible window over a timeline: first frame and frames per pixel. */
@Stable
class WaveView {
    var start by mutableDoubleStateOf(0.0)
    var perPx by mutableDoubleStateOf(0.0)
    var width by mutableIntStateOf(0)
    var total by mutableLongStateOf(0)
    /** The playhead is under the finger: do not turn the page beneath it. */
    var held = false
    private val fit get() = if (width > 0) total.toDouble() / width else 1.0

    val whole get() = perPx >= fit * 0.99

    fun update(width: Int, total: Long) {
        val all = perPx == 0.0 || perPx >= fit * 0.999
        this.width = width; this.total = total
        if (all) { perPx = fit; start = 0.0 } else clamp()
    }
    fun clamp() { perPx = perPx.coerceIn(minOf(MIN, fit), maxOf(fit, MIN)); start = start.coerceIn(0.0, maxOf(0.0, total - perPx * width)) }
    fun zoom(by: Double, atPx: Float = width / 2f) { val f = start + atPx * perPx; perPx /= by; perPx = perPx.coerceIn(minOf(MIN, fit), maxOf(fit, MIN)); start = f - atPx * perPx; clamp() }
    fun pan(px: Float) { start -= px * perPx; clamp() }
    fun show(a: Long, b: Long) { perPx = ((b - a) * 1.15 / maxOf(width, 1)); start = a - (b - a) * 0.075; clamp() }
    fun all() { perPx = fit; start = 0.0 }
    fun frame(px: Float) = (start + px * perPx).toLong().coerceIn(0, total)
    fun x(frame: Long) = ((frame - start) / perPx).toFloat()
    /** Turns the page when the playhead leaves the window. */
    fun follow(f: Long) { if (!held && perPx < fit * 0.99) { val px = x(f); if (px < 0 || px > width * 0.92f) { start = f - perPx * width * 0.08; clamp() } } }
    companion object { const val MIN = 0.05 }
}

private fun DrawScope.wave(peaks: ShortArray, color: Color, step: Float, mid: Float, half: Float) {
    val n = peaks.size / 2; val w = maxOf(1f, step * 0.72f)
    for (i in 0 until n) { val lo = peaks[2 * i] / 32767f; val hi = peaks[2 * i + 1] / 32767f; val a = mid - hi * half; val h = maxOf((hi - lo) * half, 1f); drawRect(color, Offset(i * step, a), Size(w, h)) }
}

/** The playhead: a line under a knob that is large enough to take hold of. */
private fun DrawScope.playhead(x: Float, top: Float, color: Color, mark: Color, held: Boolean) {
    val w = (if (held) 15.dp else 11.dp).toPx(); val h = KNOB.toPx(); val line = (if (held) 3.dp else 2.dp).toPx()
    drawRect(color, Offset(x - line / 2, top + h), Size(line, size.height - top - h))
    drawPath(Path().apply { moveTo(x - w, top); lineTo(x + w, top); lineTo(x + w, top + h * 0.55f); lineTo(x, top + h); lineTo(x - w, top + h * 0.55f); close() }, color)
    for (d in -1..1) drawRect(mark, Offset(x + d * 4.dp.toPx() - 0.5.dp.toPx(), top + h * 0.18f), Size(1.dp.toPx(), h * 0.36f))
}
private val KNOB = 20.dp

/** The bars alone, so that a moving playhead does not redraw them. */
@Composable
private fun Bars(peaks: ShortArray, color: Color, step: Float, modifier: Modifier) { val c = tone; Canvas(modifier) { drawRect(c.line, Offset(0f, size.height / 2), Size(size.width, 1f)); wave(peaks, color, step, size.height / 2, size.height / 2 * 0.94f) } }

/**
 * Compact waveform. With [onSeek] the playhead follows the finger; the second argument is true when it is let go.
 * [position] is read while drawing only, so playback does not recompose the screen.
 */
@Composable
fun MiniWave(t: Timeline?, revision: Int, processed: Boolean, position: () -> Long, modifier: Modifier = Modifier, onSeek: ((Long, Boolean) -> Unit)? = null) {
    val c = tone; var w by remember { mutableIntStateOf(0) }; val step = 3; val seek by rememberUpdatedState(onSeek); var scrub by remember(t) { mutableLongStateOf(-1L) }
    val peaks = remember(t, revision, processed, w) { if (t == null || w == 0 || t.frames == 0L) ShortArray(0) else t.peaks(0.0, t.frames.toDouble() / (w / step).coerceAtLeast(1), w / step, if (processed) 1 else 0) }
    Box(modifier.fillMaxWidth().onSizeChanged { w = it.width }.clipToBounds().semantics { contentDescription = tr("الموجة الصوتية", "Waveform") }.then(if (onSeek != null && t != null) Modifier.pointerInput(t) {
        fun at(x: Float) = (x.coerceIn(0f, size.width.toFloat()) / size.width * t.frames).toLong()
        detectTapGestures { seek?.invoke(at(it.x), true) }
    }.pointerInput(t) {
        fun at(x: Float) = (x.coerceIn(0f, size.width.toFloat()) / size.width * t.frames).toLong()
        detectHorizontalDragGestures(onDragEnd = { if (scrub >= 0) seek?.invoke(scrub, true); scrub = -1 }, onDragCancel = { scrub = -1 }) { ch, _ -> ch.consume(); scrub = at(ch.position.x); seek?.invoke(scrub, false) }
    } else Modifier)) {
        Bars(peaks, if (processed) c.processed else c.original, step.toFloat(), Modifier.matchParentSize())
        if (t != null && t.frames > 0 && onSeek != null) Canvas(Modifier.matchParentSize()) {
            val x = (if (scrub >= 0) scrub else position()).toFloat() / t.frames * size.width
            drawRect(c.ground.copy(alpha = 0.45f), Offset(x, 0f), Size(size.width - x, size.height)); playhead(x, 0f, c.alert, c.ground, scrub >= 0)
        }
    }
}

/** Stored-preview waveform for lists, drawn from normalised min/max pairs. */
@Composable
fun ThumbWave(peaks: ShortArray, processed: Boolean, modifier: Modifier = Modifier) {
    val c = tone
    Canvas(modifier.clipToBounds()) { if (peaks.isNotEmpty()) wave(peaks, if (processed) c.processed else c.original, size.width / (peaks.size / 2), size.height / 2, size.height / 2) else drawRect(c.line, Offset(0f, size.height / 2), Size(size.width, 1f)) }
}

/** What a finger on the editing waveform has hold of. */
private enum class Hold { None, Select, Left, Right, Playhead, Pan, Pinch }

/**
 * Editing waveform: tap to place the playhead, drag it by its knob, its line or anywhere along the ruler; drag elsewhere to select,
 * drag a boundary to adjust it, pinch to zoom, two fingers to scroll. In [panMode] a single finger scrolls.
 * Where the playhead stands on a boundary, the lower end with the handles moves the boundary and the rest moves the playhead.
 */
@Composable
fun EditWave(t: Timeline, revision: Int, processed: Boolean, view: WaveView, position: () -> Long, selection: LongRange?, seams: List<Long>, panMode: Boolean, onSelect: (LongRange?) -> Unit, onSeek: (Long, Boolean) -> Unit, modifier: Modifier = Modifier) {
    val c = tone; val sel by rememberUpdatedState(selection); val select by rememberUpdatedState(onSelect); val seek by rememberUpdatedState(onSeek); val pan by rememberUpdatedState(panMode); val now by rememberUpdatedState(position)
    var w by remember { mutableIntStateOf(0) }; var scrub by remember(t) { mutableLongStateOf(-1L) }; var held by remember { mutableStateOf(Hold.None) }
    DisposableEffect(t, w) { if (w > 0) view.update(w, t.frames); onDispose {} }
    val ready = view.perPx > 0 && view.total == t.frames
    Box(modifier.fillMaxWidth().onSizeChanged { w = it.width }.clipToBounds().semantics { contentDescription = tr("محرر الموجة الصوتية", "Waveform editor") }.pointerInput(t) {
        val slop = viewConfiguration.touchSlop; val reach = 26.dp.toPx(); val rulerZone = RULER.toPx() + 8.dp.toPx(); val handleZone = 48.dp.toPx(); val margin = 30.dp.toPx()
        awaitEachGesture {
            val down = awaitFirstDown(); val x0 = down.position.x; val y0 = down.position.y; val s0 = sel; val head = view.x(now())
            val dHead = abs(head - x0); val dLeft = if (s0 != null) abs(view.x(s0.first) - x0) else Float.MAX_VALUE; val dRight = if (s0 != null) abs(view.x(s0.last + 1) - x0) else Float.MAX_VALUE; val dEdge = minOf(dLeft, dRight)
            val edge = if (dLeft <= dRight) Hold.Left else Hold.Right
            val target = when {
                y0 < rulerZone -> Hold.Playhead
                y0 > size.height - handleZone && dEdge < reach -> edge
                dHead < reach && dHead <= dEdge + 6.dp.toPx() -> Hold.Playhead
                dEdge < reach -> edge
                else -> Hold.None
            }
            val anchor = when (target) { Hold.Left -> s0!!.last + 1; Hold.Right -> s0!!.first; else -> view.frame(x0) }
            // Something taken hold of keeps its distance to the finger, so it never jumps; the ruler brings the playhead to the finger.
            val grip = when (target) { Hold.Left -> view.x(s0!!.first) - x0; Hold.Right -> view.x(s0!!.last + 1) - x0; Hold.Playhead -> if (dHead < reach) head - x0 else 0f; else -> 0f }
            var mode = Hold.None; var x = x0; var lastDist = 0f; var lastMid = 0f; var pinched = false
            fun follow() {
                val f = view.frame(x + grip)
                if (mode == Hold.Playhead) { scrub = f; seek(f, false) } else select(if (abs(f - anchor) < 2) null else minOf(f, anchor) until maxOf(f, anchor))
            }
            try {
                while (true) {
                    // Near a side the view scrolls on by itself, also while the finger rests.
                    val push = if (mode == Hold.None || mode == Hold.Pan || mode == Hold.Pinch) 0f else if (x < margin && view.start > 0) (margin - x) else if (x > size.width - margin && view.start + view.perPx * view.width < view.total) (size.width - margin - x) else 0f
                    val e = if (push == 0f) awaitPointerEvent() else withTimeoutOrNull(16) { awaitPointerEvent() }
                    if (push != 0f) { view.pan((push * 0.35f).coerceIn(-margin, margin)); follow() }
                    if (e == null) continue
                    val p = e.changes.filter { it.pressed }; if (p.isEmpty()) break
                    if (p.size >= 2) {
                        val d = abs(p[0].position.x - p[1].position.x).coerceAtLeast(24f); val m = (p[0].position.x + p[1].position.x) / 2
                        if (!pinched) { pinched = true; if (mode == Hold.Playhead) scrub = -1; mode = Hold.Pinch } else { view.zoom((d / lastDist).toDouble(), m); view.pan(m - lastMid) }
                        lastDist = d; lastMid = m; e.changes.forEach { it.consume() }; continue
                    }
                    if (pinched) { e.changes.forEach { it.consume() }; continue }
                    val q = p[0]; if (mode == Hold.None && q.isConsumed) return@awaitEachGesture
                    if (mode == Hold.None) {
                        val moved = q.position.x - x0; if (abs(moved) < (if (target == Hold.None) slop else slop / 3)) continue
                        mode = if (target != Hold.None) target else if (pan) Hold.Pan else Hold.Select; held = mode; view.held = mode == Hold.Playhead
                    }
                    if (q.positionChanged()) { x = q.position.x; if (mode == Hold.Pan) view.pan(x - q.previousPosition.x) else follow(); q.consume() }
                }
                if (mode == Hold.Playhead) seek(scrub, true) else if (mode == Hold.None) { val f = view.frame(x0); if (s0 != null && f !in s0 && y0 >= rulerZone && dEdge >= reach) select(null); seek(f, true) }
            } finally { scrub = -1; held = Hold.None; view.held = false }
        }
    }) {
        if (ready) {
            Sound(t, revision, processed, view, w, Modifier.matchParentSize())
            Canvas(Modifier.matchParentSize()) {
                val ruler = RULER.toPx(); val h = size.height - ruler
                selection?.let { val a = view.x(it.first); val b = view.x(it.last + 1); drawRect(c.processed.copy(alpha = if (c.dark) 0.16f else 0.13f), Offset(a, ruler), Size(b - a, h)) }
                seams.forEach { val x = view.x(it); if (x in 0f..size.width) { var y = ruler; while (y < size.height) { drawRect(c.ink.copy(alpha = 0.7f), Offset(x, y), Size(1.dp.toPx(), 5.dp.toPx())); y += 9.dp.toPx() } } }
                selection?.let { r -> listOf(r.first, r.last + 1).forEachIndexed { i, f ->
                    val x = view.x(f); val on = held == (if (i == 0) Hold.Left else Hold.Right)
                    if (x in -30f..size.width + 30f) { val hw = (if (on) 20.dp else 16.dp).toPx(); val hh = 38.dp.toPx(); val l = if (i == 0) x - hw else x; drawRect(c.ink, Offset(x - 1.dp.toPx(), ruler), Size(2.dp.toPx(), h)); drawRect(c.ink, Offset(l, size.height - hh), Size(hw, hh)); for (d in listOf(-2, 2)) drawRect(c.ground, Offset(l + hw / 2 + d.dp.toPx() - 0.5.dp.toPx(), size.height - hh + 11.dp.toPx()), Size(1.dp.toPx(), hh - 22.dp.toPx())) }
                } }
                val x = view.x(if (scrub >= 0) scrub else position()); if (x in -40f..size.width + 40f) playhead(x, ruler - KNOB.toPx(), c.alert, c.ground, scrub >= 0)
            }
        }
    }
}
private val RULER = 34.dp

/** Ruler and bars of the visible window; redrawn only when the view or the sound changes. */
@Composable
private fun Sound(t: Timeline, revision: Int, processed: Boolean, view: WaveView, w: Int, modifier: Modifier) {
    val c = tone; val text = rememberTextMeasurer(); val step = 2; val cols = w / step + 1
    val peaks = remember(t, revision, processed, w, view.start, view.perPx) { if (w == 0) ShortArray(0) else t.peaks(view.start, view.perPx * step, cols, if (processed) 1 else 0) }
    Canvas(modifier) {
        val ruler = RULER.toPx(); val h = size.height - ruler; val mid = ruler + h / 2; val half = h / 2 * 0.95f
        drawRect(c.panel, Offset(0f, ruler), Size(size.width, h))
        // Ruler with 1-2-5 steps chosen to keep labels apart.
        val secPx = t.rate / view.perPx; var s = 10.0.pow(kotlin.math.floor(kotlin.math.log10(78.dp.toPx() / secPx))); for (m in listOf(1.0, 2.0, 5.0, 10.0)) if (s * m * secPx >= 78.dp.toPx()) { s *= m; break }
        if (s > 5) s = listOf(10.0, 15.0, 30.0, 60.0, 120.0, 300.0, 600.0, 900.0, 1800.0, 3600.0, 7200.0).firstOrNull { it >= s * 0.99 } ?: s
        var k = kotlin.math.ceil(view.start / t.rate / s).toLong(); val style = TextStyle(fontFamily = Plex, fontSize = 10.sp, color = c.faint, fontFeatureSettings = "tnum")
        while (k * s * t.rate <= view.start + size.width * view.perPx) {
            val x = view.x((k * s * t.rate).toLong()); drawRect(c.line, Offset(x, ruler - 6.dp.toPx()), Size(1f, h + 6.dp.toPx()))
            if (x < size.width - 40.dp.toPx()) drawText(text, timecode((k * s * t.rate + 0.5).toLong(), t.rate, s < 1), Offset(x + 4.dp.toPx(), 1.dp.toPx()), style); k++
        }
        drawRect(c.line, Offset(0f, mid), Size(size.width, 1f)); wave(peaks, if (processed) c.processed else c.original, step.toFloat(), mid, half)
    }
}
