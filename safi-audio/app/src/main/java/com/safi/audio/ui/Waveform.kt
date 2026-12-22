package com.safi.audio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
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
    private val fit get() = if (width > 0) total.toDouble() / width else 1.0

    fun update(width: Int, total: Long) {
        val whole = perPx == 0.0 || perPx >= fit * 0.999
        this.width = width; this.total = total
        if (whole) { perPx = fit; start = 0.0 } else clamp()
    }
    fun clamp() { perPx = perPx.coerceIn(minOf(MIN, fit), maxOf(fit, MIN)); start = start.coerceIn(0.0, maxOf(0.0, total - perPx * width)) }
    fun zoom(by: Double, atPx: Float = width / 2f) { val f = start + atPx * perPx; perPx /= by; perPx = perPx.coerceIn(minOf(MIN, fit), maxOf(fit, MIN)); start = f - atPx * perPx; clamp() }
    fun pan(px: Float) { start -= px * perPx; clamp() }
    fun show(a: Long, b: Long) { perPx = ((b - a) * 1.15 / maxOf(width, 1)); start = a - (b - a) * 0.075; clamp() }
    fun all() { perPx = fit; start = 0.0 }
    fun frame(px: Float) = (start + px * perPx).toLong().coerceIn(0, total)
    fun x(frame: Long) = ((frame - start) / perPx).toFloat()
    /** Turns the page when the playhead leaves the window. */
    fun follow(f: Long) { if (perPx < fit * 0.99) { val px = x(f); if (px < 0 || px > width * 0.92f) { start = f - perPx * width * 0.08; clamp() } } }
    companion object { const val MIN = 0.05 }
}

private fun DrawScope.wave(peaks: ShortArray, color: Color, step: Float, mid: Float, half: Float) {
    val n = peaks.size / 2; val w = maxOf(1f, step * 0.72f)
    for (i in 0 until n) { val lo = peaks[2 * i] / 32767f; val hi = peaks[2 * i + 1] / 32767f; val a = mid - hi * half; val h = maxOf((hi - lo) * half, 1f); drawRect(color, Offset(i * step, a), Size(w, h)) }
}

/** Compact, non-interactive or seek-only waveform. */
@Composable
fun MiniWave(t: Timeline?, revision: Int, processed: Boolean, position: Long, modifier: Modifier = Modifier, onSeek: ((Long) -> Unit)? = null) {
    val c = tone; var w by remember { mutableIntStateOf(0) }; val step = 3
    val peaks = remember(t, revision, processed, w) { if (t == null || w == 0 || t.frames == 0L) ShortArray(0) else t.peaks(0.0, t.frames.toDouble() / (w / step).coerceAtLeast(1), w / step, if (processed) 1 else 0) }
    Canvas(modifier.fillMaxWidth().onSizeChanged { w = it.width }.clipToBounds().semantics { contentDescription = tr("الموجة الصوتية", "Waveform") }.then(if (onSeek != null && t != null) Modifier.pointerInput(t) { detectTapGestures { onSeek((it.x / size.width * t.frames).toLong()) } }.pointerInput(t) { detectHorizontalDragGestures { ch, _ -> ch.consume(); onSeek((ch.position.x / size.width * t.frames).toLong().coerceIn(0, t.frames)) } } else Modifier)) {
        drawRect(c.line, Offset(0f, size.height / 2), Size(size.width, 1f))
        wave(peaks, if (processed) c.processed else c.original, step.toFloat(), size.height / 2, size.height / 2 * 0.94f)
        if (t != null && t.frames > 0 && onSeek != null) { val x = position.toFloat() / t.frames * size.width; drawRect(c.ground.copy(alpha = 0.45f), Offset(x, 0f), Size(size.width - x, size.height)); drawRect(c.ink, Offset(x - 1.dp.toPx(), 0f), Size(2.dp.toPx(), size.height)) }
    }
}

/** Stored-preview waveform for lists, drawn from normalised min/max pairs. */
@Composable
fun ThumbWave(peaks: ShortArray, processed: Boolean, modifier: Modifier = Modifier) {
    val c = tone
    Canvas(modifier.clipToBounds()) { if (peaks.isNotEmpty()) wave(peaks, if (processed) c.processed else c.original, size.width / (peaks.size / 2), size.height / 2, size.height / 2) else drawRect(c.line, Offset(0f, size.height / 2), Size(size.width, 1f)) }
}

/**
 * Editing waveform: tap to place the playhead, drag to select, drag a boundary to adjust it, pinch to zoom, two fingers to scroll.
 * In [panMode] a single finger scrolls.
 */
@Composable
fun EditWave(t: Timeline, revision: Int, processed: Boolean, view: WaveView, position: Long, selection: LongRange?, seams: List<Long>, panMode: Boolean, onSelect: (LongRange?) -> Unit, onSeek: (Long) -> Unit, modifier: Modifier = Modifier) {
    val c = tone; val text = rememberTextMeasurer(); val sel by rememberUpdatedState(selection); val select by rememberUpdatedState(onSelect); val seek by rememberUpdatedState(onSeek); val pan by rememberUpdatedState(panMode)
    var w by remember { mutableIntStateOf(0) }
    DisposableEffect(t, w) { if (w > 0) view.update(w, t.frames); onDispose {} }
    val step = 2; val cols = w / step + 1
    val ready = view.perPx > 0 && view.total == t.frames
    val peaks = remember(t, revision, processed, w, view.start, view.perPx) { if (!ready || w == 0) ShortArray(0) else t.peaks(view.start, view.perPx * step, cols, if (processed) 1 else 0) }
    Canvas(modifier.fillMaxWidth().onSizeChanged { w = it.width }.clipToBounds().semantics { contentDescription = tr("محرر الموجة الصوتية", "Waveform editor") }.pointerInput(t) {
        val slop = viewConfiguration.touchSlop; val grab = 22.dp.toPx()
        awaitEachGesture {
            val down = awaitFirstDown(); val x0 = down.position.x; val s0 = sel
            // 0 undecided, 1 new selection, 2 left edge, 3 right edge, 4 pan, 5 pinch
            var mode = 0; var anchor = view.frame(x0); var lastDist = 0f; var lastMid = 0f
            if (s0 != null) { val a = abs(view.x(s0.first) - x0); val b = abs(view.x(s0.last + 1) - x0); if (minOf(a, b) < grab) { mode = if (a <= b) 2 else 3; anchor = if (a <= b) s0.last + 1 else s0.first } }
            val edge = mode; var moved = false
            while (true) {
                val e = awaitPointerEvent(); val p = e.changes.filter { it.pressed }; if (p.isEmpty()) break
                if (p.size >= 2) {
                    val d = abs(p[0].position.x - p[1].position.x).coerceAtLeast(24f); val m = (p[0].position.x + p[1].position.x) / 2
                    if (mode != 5) { mode = 5 } else { view.zoom((d / lastDist).toDouble(), m); view.pan(m - lastMid) }
                    lastDist = d; lastMid = m; moved = true; e.changes.forEach { it.consume() }; continue
                }
                if (mode == 5) { e.changes.forEach { it.consume() }; continue }
                val q = p[0]; if (!moved && abs(q.position.x - x0) < slop) continue
                if (!moved) { moved = true; if (edge == 0) mode = if (pan) 4 else 1 }
                if (q.positionChanged()) {
                    if (mode == 4) view.pan(q.position.x - q.previousPosition.x) else {
                        if (q.position.x > size.width - 12) view.pan(-10f) else if (q.position.x < 12) view.pan(10f)
                        val f = view.frame(q.position.x); select(if (abs(f - anchor) < 2) null else minOf(f, anchor) until maxOf(f, anchor))
                    }
                    q.consume()
                }
            }
            if (!moved) { val f = view.frame(x0); if (edge == 0) { if (s0 != null && f !in s0) select(null); seek(f) } }
        }
    }) {
        if (!ready) return@Canvas
        val ruler = 22.dp.toPx(); val h = size.height - ruler; val mid = ruler + h / 2; val half = h / 2 * 0.95f
        drawRect(c.panel, Offset(0f, ruler), Size(size.width, h))
        // Ruler with 1-2-5 steps chosen to keep labels apart.
        val secPx = t.rate / view.perPx; var s = 10.0.pow(kotlin.math.floor(kotlin.math.log10(78.dp.toPx() / secPx))); for (m in listOf(1.0, 2.0, 5.0, 10.0)) if (s * m * secPx >= 78.dp.toPx()) { s *= m; break }
        if (s > 5) s = listOf(10.0, 15.0, 30.0, 60.0, 120.0, 300.0, 600.0, 900.0, 1800.0, 3600.0, 7200.0).firstOrNull { it >= s * 0.99 } ?: s
        var k = kotlin.math.ceil(view.start / t.rate / s).toLong(); val style = TextStyle(fontFamily = Plex, fontSize = 10.sp, color = c.faint, fontFeatureSettings = "tnum")
        while (k * s * t.rate <= view.start + size.width * view.perPx) {
            val x = view.x((k * s * t.rate).toLong()); drawRect(c.line, Offset(x, ruler - 6.dp.toPx()), Size(1f, h + 6.dp.toPx()))
            if (x < size.width - 40.dp.toPx()) drawText(text, timecode((k * s * t.rate + 0.5).toLong(), t.rate, s < 1), Offset(x + 4.dp.toPx(), 1.dp.toPx()), style); k++
        }
        selection?.let { val a = view.x(it.first); val b = view.x(it.last + 1); drawRect(c.processed.copy(alpha = if (c.dark) 0.16f else 0.13f), Offset(a, ruler), Size(b - a, h)) }
        drawRect(c.line, Offset(0f, mid), Size(size.width, 1f)); wave(peaks, if (processed) c.processed else c.original, step.toFloat(), mid, half)
        seams.forEach { val x = view.x(it); if (x in 0f..size.width) { var y = ruler; while (y < size.height) { drawRect(c.ink.copy(alpha = 0.7f), Offset(x, y), Size(1.dp.toPx(), 5.dp.toPx())); y += 9.dp.toPx() } } }
        selection?.let { r -> listOf(r.first, r.last + 1).forEachIndexed { i, f -> val x = view.x(f); if (x in -20f..size.width + 20f) { drawRect(c.ink, Offset(x - 1.dp.toPx(), ruler), Size(2.dp.toPx(), h)); val hw = 12.dp.toPx(); val hh = 26.dp.toPx(); drawRect(c.ink, Offset(if (i == 0) x - hw else x, size.height - hh), Size(hw, hh)); drawRect(c.ground, Offset((if (i == 0) x - hw else x) + hw / 2 - 1.dp.toPx(), size.height - hh + 7.dp.toPx()), Size(2.dp.toPx(), hh - 14.dp.toPx())) } } }
        val x = view.x(position); if (x in -2f..size.width + 2f) { drawRect(c.alert, Offset(x - 1.dp.toPx(), ruler - 8.dp.toPx()), Size(2.dp.toPx(), h + 8.dp.toPx())); drawRect(c.alert, Offset(x - 5.dp.toPx(), ruler - 10.dp.toPx()), Size(10.dp.toPx(), 5.dp.toPx())) }
    }
}
