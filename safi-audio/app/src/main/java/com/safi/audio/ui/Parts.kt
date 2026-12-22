package com.safi.audio.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.safi.audio.data.tr
import java.util.Locale
import kotlin.math.roundToInt

fun timecode(frames: Long, rate: Int, millis: Boolean = true): String {
    val ms = if (rate > 0) (frames * 1000.0 / rate).toLong() else 0; val h = ms / 3_600_000; val m = ms / 60_000 % 60; val s = ms / 1000 % 60
    val head = if (h > 0) "%d:%02d:%02d".format(Locale.US, h, m, s) else "%02d:%02d".format(Locale.US, m, s)
    return if (millis) head + ".%03d".format(Locale.US, ms % 1000) else head
}
/** Accepts 1:02:03.456, 02:03.4, 75 or 75.25. */
fun parseTime(s: String): Double? {
    val t = s.trim().map { if (it in '٠'..'٩') '0' + (it - '٠') else if (it == '٫' || it == ',') '.' else it }.joinToString("")
    val p = t.split(':'); if (p.isEmpty() || p.size > 3) return null
    var v = 0.0; for ((i, x) in p.withIndex()) { val n = x.toDoubleOrNull() ?: return null; if (n < 0 || (i > 0 && n >= 60)) return null; v = v * 60 + n }
    return v
}
fun number(v: Float, decimals: Int = if (v == v.roundToInt().toFloat()) 0 else 1) = "%.${decimals}f".format(Locale.US, v)

fun kHz(rate: Int) = "%s kHz".format(java.math.BigDecimal(rate).movePointLeft(3).stripTrailingZeros().toPlainString())
/** Keeps a signed or Latin value in its own direction inside an Arabic sentence. */
fun iso(s: String) = "\u2066$s\u2069"

/** Latin digits, units and time codes keep left-to-right order inside Arabic text. */
@Composable
fun Num(text: String, modifier: Modifier = Modifier, style: TextStyle = MaterialTheme.typography.labelLarge, color: Color = tone.ink, align: TextAlign? = null) =
    Text(text, modifier, color = color, style = style.merge(Digits).copy(textDirection = TextDirection.Ltr), textAlign = align, maxLines = 1)

@Composable fun Rule(modifier: Modifier = Modifier) = HorizontalDivider(modifier, 1.dp, tone.line)

@Composable
fun Heading(text: String, modifier: Modifier = Modifier, trailing: @Composable RowScope.() -> Unit = {}) = Row(modifier.fillMaxWidth().padding(top = 26.dp, bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(text, Modifier.weight(1f), style = MaterialTheme.typography.titleMedium); trailing()
}

@Composable
fun Primary(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, color: Color = tone.processed, onColor: Color = tone.onProcessed) =
    Button(onClick, modifier.heightIn(min = 50.dp), enabled, RoundedCornerShape(6.dp), ButtonDefaults.buttonColors(color, onColor, tone.raised, tone.faint), contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp)) {
        icon?.let { Icon(it, null, Modifier.size(20.dp)); Spacer(Modifier.width(10.dp)) }; Text(text, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }

@Composable
fun Secondary(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true) =
    OutlinedButton(onClick, modifier.heightIn(min = 50.dp), enabled, RoundedCornerShape(6.dp), ButtonDefaults.outlinedButtonColors(contentColor = tone.ink, disabledContentColor = tone.faint), border = androidx.compose.foundation.BorderStroke(1.dp, tone.line), contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp)) {
        icon?.let { Icon(it, null, Modifier.size(19.dp)); Spacer(Modifier.width(8.dp)) }; Text(text, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }

@Composable
fun Tool(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, tint: Color = tone.ink) =
    Column(modifier.clip(RoundedCornerShape(6.dp)).clickable(enabled, onClickLabel = label, role = Role.Button, onClick = onClick).defaultMinSize(62.dp, 58.dp).padding(horizontal = 6.dp, vertical = 8.dp).alpha(if (enabled) 1f else 0.38f), Arrangement.Center, Alignment.CenterHorizontally) {
        Icon(icon, null, Modifier.size(22.dp), tint); Spacer(Modifier.height(4.dp)); Text(label, style = MaterialTheme.typography.labelSmall, color = tone.soft, maxLines = 1, textAlign = TextAlign.Center)
    }

@Composable
fun IconAction(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, tint: Color = tone.ink) =
    IconButton(onClick, modifier, enabled) { Icon(icon, label, Modifier.size(24.dp), if (enabled) tint else tone.faint) }

/** Row of mutually exclusive choices. */
@Composable
@OptIn(ExperimentalLayoutApi::class)
fun <T> Choices(options: List<Pair<T, String>>, selected: T?, onPick: (T) -> Unit, modifier: Modifier = Modifier, latin: Boolean = false) =
    FlowRow(modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(8.dp)) {
        options.forEach { (v, l) ->
            val on = v == selected
            Box(Modifier.clip(RoundedCornerShape(5.dp)).background(if (on) tone.processed.copy(alpha = if (tone.dark) 0.18f else 0.14f) else Color.Transparent).border(1.dp, if (on) tone.processed else tone.line, RoundedCornerShape(5.dp))
                .selectable(on, role = Role.RadioButton) { onPick(v) }.heightIn(min = 44.dp).padding(horizontal = 14.dp), Alignment.Center) {
                if (latin) Num(l, color = if (on) tone.processed else tone.ink) else Text(l, style = MaterialTheme.typography.labelLarge, color = if (on) tone.processed else tone.ink, maxLines = 1)
            }
        }
    }

@Composable
fun Toggle(checked: Boolean, onChange: (Boolean) -> Unit, label: String, modifier: Modifier = Modifier) {
    val x by animateFloatAsState(if (checked) 1f else 0f, label = "toggle"); val t = tone; val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    Box(modifier.size(56.dp, 44.dp).toggleable(checked, role = Role.Switch, onValueChange = onChange).semantics { contentDescription = label }, Alignment.Center) {
        Canvas(Modifier.size(42.dp, 22.dp)) {
            drawRoundRect(if (checked) t.processed.copy(alpha = 0.28f) else t.raised, cornerRadius = CornerRadius(5.dp.toPx())); drawRoundRect(if (checked) t.processed else t.faint, cornerRadius = CornerRadius(5.dp.toPx()), style = androidx.compose.ui.graphics.drawscope.Stroke(1.dp.toPx()))
            val w = 16.dp.toPx(); val pad = 3.dp.toPx(); val p = if (rtl) 1 - x else x
            drawRoundRect(if (checked) t.processed else t.soft, Offset(pad + p * (size.width - w - 2 * pad), pad), Size(w, size.height - 2 * pad), CornerRadius(3.dp.toPx()))
        }
    }
}

/** Console-style horizontal fader. Double tap returns to the default value. */
@Composable
fun Fader(value: Float, range: ClosedFloatingPointRange<Float>, onChange: (Float) -> Unit, label: String, modifier: Modifier = Modifier, default: Float? = null, step: Float = 1f, enabled: Boolean = true, color: Color = tone.processed) {
    val t = tone; val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl; val cur by rememberUpdatedState(onChange); val span = range.endInclusive - range.start
    fun snap(v: Float) = ((v / step).roundToInt() * step).coerceIn(range.start, range.endInclusive)
    var width by remember { mutableFloatStateOf(1f) }
    fun at(x: Float): Float { val f = (x / width).coerceIn(0f, 1f); return snap(range.start + (if (rtl) 1 - f else f) * span) }
    Canvas(modifier.fillMaxWidth().height(44.dp).alpha(if (enabled) 1f else 0.4f)
        .semantics { contentDescription = label; progressBarRangeInfo = ProgressBarRangeInfo(value, range); setProgress { v -> if (enabled) cur(snap(v)); enabled } }
        .pointerInput(enabled, rtl, range, step) { if (enabled) detectTapGestures(onDoubleTap = { default?.let { cur(it) } }, onTap = { cur(at(it.x)) }) }
        .pointerInput(enabled, rtl, range, step) { if (enabled) detectHorizontalDragGestures { c, _ -> c.consume(); cur(at(c.position.x)) } }) {
        width = size.width; val cy = size.height / 2; val f = ((value - range.start) / span).coerceIn(0f, 1f); fun px(q: Float) = (if (rtl) 1 - q else q) * size.width
        val zero = if (range.start < 0 && range.endInclusive > 0) -range.start / span else 0f; val h = 4.dp.toPx()
        drawRoundRect(t.raised, Offset(0f, cy - h / 2), Size(size.width, h), CornerRadius(h / 2))
        val a = px(zero); val b = px(f); drawRect(color, Offset(minOf(a, b), cy - h / 2), Size(kotlin.math.abs(b - a), h))
        for (i in 0..10) drawRect(t.line, Offset(px(i / 10f) - 0.5f, cy + 9.dp.toPx()), Size(1.dp.toPx(), 3.dp.toPx()))
        val w = 10.dp.toPx(); val k = 22.dp.toPx(); val x = (b - w / 2).coerceIn(0f, size.width - w)
        drawRoundRect(t.ink, Offset(x, cy - k / 2), Size(w, k), CornerRadius(2.dp.toPx())); drawRect(color, Offset(x + w / 2 - 1.dp.toPx(), cy - k / 2 + 4.dp.toPx()), Size(2.dp.toPx(), k - 8.dp.toPx()))
    }
}

@Composable
fun Labelled(label: String, value: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) = Column(modifier.fillMaxWidth().padding(top = 8.dp)) {
    Row(verticalAlignment = Alignment.CenterVertically) { Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = tone.soft); Num(value) }; content()
}

@Composable
fun Fact(label: String, value: String, modifier: Modifier = Modifier) = Row(modifier.fillMaxWidth().padding(vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = tone.soft); Num(value)
}

@Composable
fun Note(text: String, modifier: Modifier = Modifier, color: Color = tone.original) = Row(modifier.fillMaxWidth().height(IntrinsicSize.Min)) {
    Box(Modifier.width(3.dp).fillMaxHeight().background(color)); Text(text, Modifier.padding(horizontal = 12.dp, vertical = 4.dp), style = MaterialTheme.typography.bodyMedium, color = tone.soft)
}

/** Millisecond time entry; commits on Done or when focus leaves. */
@Composable
fun TimeField(label: String, frames: Long?, rate: Int, onCommit: (Long) -> Unit, modifier: Modifier = Modifier, readOnly: Boolean = false) {
    var editing by remember { mutableStateOf(false) }; var text by remember { mutableStateOf("") }; val focus = LocalFocusManager.current
    val shown = frames?.let { timecode(it, rate) } ?: "--:--.---"
    fun commit() { if (editing) { editing = false; parseTime(text)?.let { onCommit((it * rate).toLong()) } } }
    Column(modifier) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = tone.faint)
        BasicTextField(
            if (editing) text else shown, { text = it.take(14) },
            Modifier.fillMaxWidth().padding(top = 4.dp).border(1.dp, if (editing) tone.processed else tone.line, RoundedCornerShape(4.dp)).padding(horizontal = 8.dp, vertical = 11.dp)
                .onFocusChanged { s -> val f = s.isFocused; if (f && !editing) { text = shown.takeIf { frames != null }.orEmpty(); editing = true } else if (!f) commit() }.semantics { contentDescription = label },
            readOnly = readOnly, enabled = !readOnly, singleLine = true, textStyle = MaterialTheme.typography.labelLarge.merge(Digits).copy(color = if (frames == null && !editing) tone.faint else tone.ink, textDirection = TextDirection.Ltr, textAlign = TextAlign.Center),
            cursorBrush = SolidColor(tone.processed), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text, imeAction = ImeAction.Done), keyboardActions = KeyboardActions(onDone = { commit(); focus.clearFocus() }),
        )
    }
}

@Composable
fun Confirm(title: String, body: String, action: String, onDismiss: () -> Unit, onConfirm: () -> Unit, danger: Boolean = false) = AlertDialog(onDismiss,
    { TextButton({ onConfirm(); onDismiss() }) { Text(action, color = if (danger) tone.alert else tone.processed) } }, dismissButton = { TextButton(onDismiss) { Text(tr("رجوع", "Back"), color = tone.soft) } },
    title = { Text(title, style = MaterialTheme.typography.titleLarge) }, text = { Text(body) }, shape = RoundedCornerShape(8.dp), containerColor = tone.panel)

@Composable
fun NameDialog(title: String, initial: String, onDismiss: () -> Unit, onDone: (String) -> Unit) {
    var t by remember { mutableStateOf(initial) }
    AlertDialog(onDismiss, { TextButton({ onDone(t); onDismiss() }, enabled = t.isNotBlank()) { Text(tr("حفظ", "Save"), color = tone.processed) } }, dismissButton = { TextButton(onDismiss) { Text(tr("رجوع", "Back"), color = tone.soft) } },
        title = { Text(title, style = MaterialTheme.typography.titleLarge) }, text = { OutlinedTextField(t, { t = it.take(80) }, singleLine = true, modifier = Modifier.fillMaxWidth()) }, shape = RoundedCornerShape(8.dp), containerColor = tone.panel)
}

/** Keeps time-based graphics left to right in both languages. */
@Composable fun Ltr(content: @Composable () -> Unit) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr, content = content)
