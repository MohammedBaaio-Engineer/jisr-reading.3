package com.safi.audio.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.DocumentsContract
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.safi.audio.Overlay
import com.safi.audio.Studio
import com.safi.audio.data.*
import com.safi.audio.engine.ExportSpec
import com.safi.audio.engine.Formats
import com.safi.audio.engine.Native
import kotlin.math.log10
import kotlin.math.pow
import kotlin.math.roundToInt

/** Full-screen task page with a title bar and an optional fixed footer. */
@Composable
fun Page(title: String, onClose: () -> Unit, footer: (@Composable ColumnScope.() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    BackHandler(onBack = onClose)
    Surface(Modifier.fillMaxSize(), color = tone.ground) {
        Column(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing)) {
            Row(Modifier.fillMaxWidth().padding(start = 18.dp, end = 6.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) { Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge); IconAction(Icons.Rounded.Close, tr("إغلاق", "Close"), onClose) }
            Rule(); Column(Modifier.weight(1f).align(Alignment.CenterHorizontally).widthIn(max = 640.dp).verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) { content(); Spacer(Modifier.height(20.dp)) }
            footer?.let { Rule(); Column(Modifier.fillMaxWidth().background(tone.panel).padding(horizontal = sidePad, vertical = 12.dp), horizontalAlignment = Alignment.CenterHorizontally, content = it) }
        }
    }
}

@Composable
fun InfoPage(studio: Studio) {
    val i = studio.pending ?: return
    Page(if (studio.pendingMerge) tr("دمج ملف", "Merge file") else tr("معلومات الملف", "File details"), studio::dismissImport, {
        Primary(if (studio.pendingMerge) tr("إضافة إلى المشروع", "Add to project") else tr("استيراد وتحليل", "Import and analyse"), studio::confirmImport, Modifier.fillMaxWidth(), Icons.Rounded.Check)
    }) {
        Text(i.name, Modifier.padding(vertical = 18.dp), style = MaterialTheme.typography.titleMedium)
        Rule(); Fact(tr("المدة", "Duration"), timecode((i.seconds * 1000).toLong(), 1000, false)); Rule(); Fact(tr("الصيغة", "Format"), i.format); Rule(); Fact(tr("معدل العينات", "Sample rate"), "${i.rate} Hz"); Rule()
        Fact(tr("عمق البت", "Bit depth"), if (i.bits > 0) "${i.bits}-bit" else tr("غير محدد في الصيغ المضغوطة", "Not defined for compressed audio")); Rule(); Fact(tr("القنوات", "Channels"), when (i.channels) { 1 -> tr("أحادي", "Mono"); 2 -> tr("ستيريو", "Stereo"); else -> "${i.channels}" }); Rule(); Fact(tr("حجم الملف", "File size"), if (i.size > 0) Studio.bytes(i.size) else tr("غير معروف", "Unknown")); Rule()
        Spacer(Modifier.height(16.dp)); if (i.video) Note(tr("يُستخرج المسار الصوتي من الفيديو، ولا يتغير ملف الفيديو.", "Only the audio track is extracted. The video file is not changed."), color = tone.processed)
        if (i.channels > 2) Note(tr("سيُحول الصوت إلى ستيريو لأن التحرير يدعم قناتين على الأكثر.", "Audio is mixed to stereo, since editing supports up to two channels."), Modifier.padding(top = 10.dp))
        if (studio.pendingMerge) Note(tr("سيُضاف الملف في نهاية المشروع. تستطيع نقله من قائمة المقاطع، ثم تطبيق التنقية عليه.", "The file is added at the end. Move it from the clip list, then apply cleaning to it."), Modifier.padding(top = 10.dp), tone.processed)
    }
}

@Composable
fun RecordPage(studio: Studio) {
    val c = LocalContext.current; val s by studio.recorder.state.collectAsState(); var stereo by remember { mutableStateOf(false) }; var discard by remember { mutableStateOf(false) }; var denied by remember { mutableStateOf(false) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> denied = !ok; if (ok) studio.startRecording(stereo) }
    LaunchedEffect(s.error) { s.error?.let { studio.message = it } }
    val close = { if (s.active) discard = true else studio.overlay = Overlay.None }
    val rec = @Composable { m: Modifier -> Primary(tr("بدء التسجيل", "Start recording"), { if (ContextCompat.checkSelfPermission(c, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) studio.startRecording(stereo) else ask.launch(Manifest.permission.RECORD_AUDIO) }, m, Icons.Rounded.Mic, color = tone.alert, onColor = if (tone.dark) tone.ground else tone.onProcessed) }
    Page(tr("تسجيل جديد", "New recording"), close, {
        if (!s.active) rec(Modifier.fillMaxWidth()) else Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Secondary(if (s.paused) tr("متابعة", "Resume") else tr("إيقاف مؤقت", "Pause"), { studio.recorder.setPaused(!s.paused) }, Modifier.weight(1f), if (s.paused) Icons.Rounded.Mic else Icons.Rounded.Pause)
            Primary(tr("إنهاء وحفظ", "Finish and save"), { studio.finishRecording(true) }, Modifier.weight(1.4f), Icons.Rounded.Check)
        }
    }) {
        Num(timecode(s.frames, 48000, false), Modifier.fillMaxWidth().padding(top = 40.dp), MaterialTheme.typography.headlineMedium.copy(fontSize = androidx.compose.ui.unit.TextUnit(52f, androidx.compose.ui.unit.TextUnitType.Sp), lineHeight = androidx.compose.ui.unit.TextUnit(64f, androidx.compose.ui.unit.TextUnitType.Sp)), align = TextAlign.Center)
        Text(when { s.paused -> tr("متوقف مؤقتا", "Paused"); s.active -> tr("يسجّل الآن", "Recording"); else -> "" }, Modifier.fillMaxWidth(), textAlign = TextAlign.Center, color = if (s.active && !s.paused) tone.alert else tone.soft)
        val t = tone
        Ltr { Canvas(Modifier.fillMaxWidth().padding(vertical = 24.dp).height(120.dp)) { drawRect(t.line, Offset(0f, size.height / 2), Size(size.width, 1f)); val n = 160; val w = size.width / n; s.levels.forEachIndexed { i, v -> val h = (v.pow(0.6f) * size.height).coerceAtLeast(2f); drawRect(if (v >= 0.98f) t.alert else t.original, Offset(size.width - (s.levels.size - i) * w, (size.height - h) / 2), Size(w * 0.7f, h)) } } }
        val db = if (s.peak > 0) 20 * log10(s.peak) else -90f
        if (s.active) Fact(tr("الذروة", "Peak"), "${number(db, 0)} dBFS"); if (s.clipped) Note(tr("الصوت مرتفع جدا وبدأ يتشوه. أبعد الميكروفون قليلا.", "The sound is too loud and distorting. Move the microphone away."), color = tone.alert)
        if (!s.active) { Text(tr("القنوات", "Channels"), Modifier.padding(bottom = 8.dp), style = MaterialTheme.typography.titleSmall); Choices(listOf(false to tr("أحادي، للكلام", "Mono, for speech"), true to tr("ستيريو", "Stereo")), stereo, { stereo = it }); Fact(tr("جودة التسجيل", "Recording quality"), "WAV 48 kHz / 24-bit", Modifier.padding(top = 10.dp)) }
        if (denied) { Note(tr("يحتاج التسجيل إلى إذن الميكروفون. فعّله من إعدادات التطبيق.", "Recording needs microphone access. Allow it in the app settings."), Modifier.padding(top = 12.dp), tone.alert); TextButton({ c.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.packageName, null))) }) { Text(tr("فتح إعدادات التطبيق", "Open app settings"), color = tone.processed) } }
    }
    if (discard) Confirm(tr("إلغاء التسجيل؟", "Discard this recording?"), tr("سيُحذف ما سُجل حتى الآن.", "What has been recorded so far will be deleted."), tr("حذف التسجيل", "Discard"), { discard = false }, { studio.finishRecording(false) }, true)
}

@Composable
fun ExportPage(studio: Studio) {
    val p = studio.project ?: return; val set = studio.settings; val c = LocalContext.current; val job by studio.job.collectAsState()
    var name by remember { mutableStateOf(p.name) }; var f by remember { mutableStateOf(set.format) }; var rate by remember { mutableIntStateOf(set.rate) }; var bits by remember { mutableIntStateOf(24) }; var kbps by remember { mutableIntStateOf(set.kbps) }
    var ch by remember { mutableIntStateOf(0) }; var norm by remember { mutableStateOf(false) }; var lufs by remember { mutableFloatStateOf(-16f) }; var processed by remember { mutableStateOf(p.processed) }; var part by remember { mutableStateOf(false) }
    val outCh = if (ch > 0) ch else p.channels; val rates = Formats.rates(f); val r = rates.minBy { kotlin.math.abs(it - rate) }; val depths = Formats.depths(f); val b = if (bits in depths) bits else depths.lastOrNull() ?: 16; val brs = Formats.bitrates(f, r, outCh); val k = brs.lastOrNull { it <= kbps } ?: brs.firstOrNull() ?: 0
    val sel = studio.selection.takeIf { part }; val spec = ExportSpec(f, r, b, k, ch, norm, lufs, -1f, processed && p.processed, sel?.first ?: 0, sel?.let { it.last + 1 } ?: -1); val seconds = (sel?.let { it.last + 1 - it.first } ?: p.frames).toDouble() / p.rate
    val noPicker = { studio.say("لا يوجد مدير ملفات على هذا الجهاز", "No file manager on this device") }
    val create = rememberCreator({ studio.export(spec, it) }, noPicker); val file = name.trim().ifBlank { p.name }.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "-").take(100) + ".$f"
    val done = studio.liveExported
    Page(tr("تصدير", "Export"), { studio.overlay = Overlay.None; }, {
        Row(Modifier.fillMaxWidth().padding(bottom = 10.dp)) { Text(tr("الحجم المتوقع", "Estimated size"), Modifier.weight(1f), color = tone.soft); Num((if (f == "flac") "≈ " else "") + Studio.bytes(Formats.estimate(spec, seconds, p.channels))) }
        Primary(tr("اختيار المجلد والحفظ", "Choose folder and save"), { studio.liveExported = null; create(Formats.mime.getValue(f), file) }, Modifier.fillMaxWidth(), Icons.Rounded.SaveAlt, job == null)
        set.folder?.let { tree -> TextButton({
            val u = Uri.parse(tree); studio.liveExported = null
            runCatching { DocumentsContract.createDocument(c.contentResolver, DocumentsContract.buildDocumentUriUsingTree(u, DocumentsContract.getTreeDocumentId(u)), Formats.mime.getValue(f), file)!! }.onSuccess { studio.export(spec, it) }.onFailure { studio.say("تعذر الوصول إلى مجلد الحفظ الافتراضي. اختره من جديد في الإعدادات.", "The default folder is unavailable. Choose it again in Settings.") }
        }, enabled = job == null) { Text(tr("حفظ في المجلد الافتراضي", "Save to the default folder"), color = tone.processed) } }
    }) {
        if (done != null) Row(Modifier.fillMaxWidth().padding(top = 16.dp), verticalAlignment = Alignment.CenterVertically) { Note(tr("حُفظ الملف بنجاح", "File saved"), Modifier.weight(1f), tone.processed); Secondary(tr("مشاركة", "Share"), { runCatching { c.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(Formats.mime[f]).putExtra(Intent.EXTRA_STREAM, done).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null)) } }, icon = Icons.Rounded.Share) }
        if (p.processed && p.stale) Note(tr("غيّرت إعدادات التنقية بعد آخر تطبيق. سيُصدّر آخر ما طُبق.", "Cleaning settings changed since the last render. The last applied version is exported."), Modifier.padding(top = 14.dp))
        OutlinedTextField(name, { name = it.take(100) }, Modifier.fillMaxWidth().padding(top = 18.dp), label = { Text(tr("اسم الملف", "File name")) }, singleLine = true, suffix = { Num(".$f", color = tone.faint) })
        Heading(tr("النسخة", "Version")); Choices(listOfNotNull(if (p.processed) true to tr("المعالجة", "Processed") else null, false to tr("الأصلية مع التعديلات", "Original with edits")), processed && p.processed, { processed = it })
        if (studio.selection != null) { Spacer(Modifier.height(10.dp)); Choices(listOf(false to tr("المشروع كاملا", "Whole project"), true to tr("الجزء المحدد فقط", "Selection only")), part, { part = it }) }
        Heading(tr("الصيغة", "Format")); Choices(Formats.all.map { it to it.uppercase() }, f, { f = it }, latin = true)
        Text(when (f) { "wav" -> tr("بلا ضغط، للأرشفة والمونتاج", "Uncompressed, for archiving and editing"); "flac" -> tr("مضغوط بلا أي فقد", "Compressed with no loss"); "mp3" -> tr("يعمل على كل الأجهزة", "Plays everywhere"); "m4a" -> tr("‏AAC داخل حاوية MP4", "AAC in an MP4 container"); "aac" -> tr("‏AAC خام دون حاوية", "Raw AAC stream"); else -> "Ogg Vorbis" }, Modifier.padding(top = 8.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
        Heading(tr("معدل العينات", "Sample rate")); Choices(rates.map { it to kHz(it) }, r, { rate = it }, latin = true)
        if (r < p.rate) Note(tr("أقل من معدل المشروع (${iso(kHz(p.rate))})، وستفقد الترددات العليا.", "Lower than the project (${iso(kHz(p.rate))}); the highest frequencies are lost."), Modifier.padding(top = 10.dp))
        if (depths.isNotEmpty()) { Heading(tr("عمق البت", "Bit depth")); Choices(depths.map { it to if (it == 32) "32-bit float" else "$it-bit" }, b, { bits = it }, latin = true) }
        if (brs.isNotEmpty()) { Heading(tr("معدل البت", "Bitrate")); Choices(brs.map { it to "$it kbps" }, k, { kbps = it }, latin = true) }
        Heading(tr("القنوات", "Channels")); Choices(listOf(0 to tr("كالمشروع", "As project"), 1 to tr("أحادي", "Mono"), 2 to tr("ستيريو", "Stereo")), ch, { ch = it })
        Row(Modifier.fillMaxWidth().padding(top = 18.dp), verticalAlignment = Alignment.CenterVertically) { Text(tr("توحيد الجهارة عند التصدير", "Normalise loudness on export"), Modifier.weight(1f), style = MaterialTheme.typography.titleMedium); Toggle(norm, { norm = it }, tr("توحيد الجهارة", "Normalise loudness")) }
        if (norm) Labelled(tr("الجهارة المستهدفة", "Target"), "${number(lufs, 1)} LUFS") { Fader(lufs, -30f..-9f, { lufs = it }, tr("الجهارة المستهدفة", "Target"), default = -16f, step = 0.5f) }
        Text(tr("تُحد الذروة عند ${iso("-1 dBTP")} إن تجاوزتها، حتى لا يتشوه الصوت.", "Peaks are limited to -1 dBTP if they exceed it, so the export never clips."), Modifier.padding(top = 10.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
    }
}

@Composable
fun ComparePage(studio: Studio) {
    val pair = studio.comparison; val st by studio.player.state.collectAsState(); val position = studio.player.position.collectAsState(); val pos = remember(position) { { position.value } }; val scrub = { f: Long, done: Boolean -> if (done || !studio.player.state.value.playing) studio.player.seek(f) }
    Page(tr("الذكاء الاصطناعي أم التقليدية؟", "AI or classic?"), studio::closeComparison, { if (pair != null) Primary(if (studio.compareAi) tr("اعتماد الذكاء الاصطناعي", "Use AI") else tr("اعتماد المعالجة التقليدية", "Use classic"), studio::adoptComparison, Modifier.fillMaxWidth(), Icons.Rounded.Check) }) {
        if (pair == null) { Text(tr("يجهز المقطع نفسه بالطريقتين…", "Preparing the same passage both ways…"), Modifier.padding(vertical = 24.dp), color = tone.soft); LinearProgressIndicator(Modifier.fillMaxWidth(), color = tone.processed, trackColor = tone.line); return@Page }
        val now = if (studio.compareAi) pair.second else pair.first
        Text(tr("المقطع نفسه بالموضع نفسه. بدّل أثناء التشغيل واسمع الفرق.", "The same passage at the same position. Switch while it plays."), Modifier.padding(vertical = 16.dp), color = tone.soft)
        Choices(listOf(true to tr("الذكاء الاصطناعي", "AI"), false to tr("التقليدية", "Classic")), studio.compareAi, studio::chooseComparison)
        Ltr { MiniWave(now.timeline, 0, st.processed, pos, Modifier.padding(top = 16.dp).height(110.dp).background(tone.panel), scrub) }
        AbSwitch(st.processed, true, studio.player::setProcessed, Modifier.fillMaxWidth().padding(top = 14.dp)); Secondary(if (st.playing) tr("إيقاف مؤقت", "Pause") else tr("تشغيل", "Play"), studio.player::toggle, Modifier.fillMaxWidth().padding(top = 10.dp), if (st.playing) Icons.Rounded.Pause else Icons.Rounded.PlayArrow)
        Heading(tr("انخفاض ضوضاء الخلفية", "Background noise drop")); Fact(tr("الذكاء الاصطناعي", "AI"), "${number(pair.second.report["noiseDrop"] ?: 0f, 1)} dB"); Rule(); Fact(tr("التقليدية", "Classic"), "${number(pair.first.report["noiseDrop"] ?: 0f, 1)} dB")
        Text(tr("الرقم الأكبر لا يعني دائما صوتا أفضل. احكم بأذنك على طبيعية الكلام.", "A bigger number is not always a better sound. Judge how natural the speech is."), Modifier.padding(top = 10.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
    }
}

private val curveHz = FloatArray(180) { 20f * 1000f.pow(it / 179f) }

@Composable
fun EqualizerPage(studio: Studio) {
    val p = studio.project ?: return; val v = p.params; val on = v.isOn("eq"); val st by studio.player.state.collectAsState(); val t = tone
    fun set(k: String, x: Float) = studio.set(mapOf(k to x, "eq.on" to 1f))
    val db = remember(v, p.rate) { FloatArray(curveHz.size).also { Native.eqCurve((Modules.eqKeys().associateWith { k -> v.value(k) }).entries.joinToString(";") { "${it.key}=${it.value}" }, p.rate, curveHz, it) } }
    Page(tr("المعادل الصوتي", "Equalizer"), { studio.overlay = Overlay.None }, { Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Secondary(tr("معاينة", "Preview"), { studio.startPreview() }, Modifier.weight(1f), Icons.Rounded.Hearing, !studio.previewing); Secondary(if (st.playing) tr("إيقاف مؤقت", "Pause") else tr("تشغيل", "Play"), studio.player::toggle, Modifier.weight(1f), if (st.playing) Icons.Rounded.Pause else Icons.Rounded.PlayArrow)
    } }) {
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) { Text(if (on) tr("يعمل", "On") else tr("متوقف", "Off"), Modifier.weight(1f), color = tone.soft); TextButton({ studio.reset(Modules.byId.getValue("eq")) }) { Text(tr("إعادة الضبط", "Reset"), color = tone.ink) }; Toggle(on, { studio.enable("eq", it) }, tr("المعادل الصوتي", "Equalizer")) }
        Ltr { Canvas(Modifier.fillMaxWidth().height(140.dp).background(tone.panel).semantics { contentDescription = tr("منحنى المعادل", "Equalizer curve") }) {
            fun y(d: Float) = size.height / 2 - d.coerceIn(-18f, 18f) / 18f * size.height / 2 * 0.95f
            for (d in listOf(-12f, -6f, 0f, 6f, 12f)) drawRect(if (d == 0f) t.faint else t.line, Offset(0f, y(d)), Size(size.width, 1f)); for (h in listOf(100f, 1000f, 10000f)) drawRect(t.line, Offset(log10(h / 20) / 3 * size.width, 0f), Size(1f, size.height))
            val path = Path(); db.forEachIndexed { i, d -> val x = i / 179f * size.width; if (i == 0) path.moveTo(x, y(d)) else path.lineTo(x, y(d)) }; drawPath(path, if (on) t.processed else t.faint, style = Stroke(2.dp.toPx())) }
            Row(Modifier.fillMaxWidth().padding(top = 4.dp), Arrangement.SpaceBetween) { listOf("20 Hz", "200 Hz", "2 kHz", "20 kHz").forEach { Num(it, color = tone.faint, style = MaterialTheme.typography.labelSmall) } } }
        Heading(tr("إعدادات جاهزة", "Presets")); Choices(Modules.eqPresets.map { it to tr(it.ar, it.en) }, Modules.eqPresets.firstOrNull { q -> v.value("eq.mode") < 0.5f && q.values.all { (k, x) -> v.value(k) == x } }, { studio.set(it.values + mapOf("eq.on" to 1f, "eq.mode" to 0f)) })
        Spacer(Modifier.height(18.dp)); Choices(listOf(0f to tr("رسومي بعشرة نطاقات", "10-band graphic"), 1f to tr("بارامتري", "Parametric")), v.value("eq.mode"), { set("eq.mode", it) })
        if (v.value("eq.mode") < 0.5f) Ltr { Row(Modifier.fillMaxWidth().padding(top = 14.dp)) { Modules.eqHz.forEachIndexed { i, hz -> Band(hz, v.value("eq.g$i"), { set("eq.g$i", it) }, Modifier.weight(1f)) } } }
        else repeat(6) { i -> Parametric(p, i, ::set) }
        Heading(tr("ضبط سريع", "Quick tone")); Modules.eqMacros.forEach { c -> Labelled(tr(c.ar, c.en), unit(v.value(c.key), c)) { Fader(v.value(c.key), c.min..c.max, { set(c.key, it) }, tr(c.ar, c.en), default = 0f, step = 0.5f) } }
    }
}

@Composable
private fun Band(hz: String, v: Float, set: (Float) -> Unit, modifier: Modifier) = Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
    val t = tone; val cur by rememberUpdatedState(set); fun at(y: Float, h: Int) = (((1 - (y / h).coerceIn(0f, 1f)) * 24 - 12) * 2).roundToInt() / 2f
    Num((if (v > 0) "+" else "") + number(v), color = if (v == 0f) tone.faint else tone.ink, style = MaterialTheme.typography.labelSmall)
    Canvas(Modifier.fillMaxWidth().height(170.dp).semantics { contentDescription = "$hz Hz"; progressBarRangeInfo = ProgressBarRangeInfo(v, -12f..12f); setProgress { cur((it * 2).roundToInt() / 2f); true } }.pointerInput(Unit) { detectTapGestures(onDoubleTap = { cur(0f) }, onTap = { cur(at(it.y, size.height)) }) }.pointerInput(Unit) { detectVerticalDragGestures { c, _ -> c.consume(); cur(at(c.position.y, size.height)) } }) {
        val x = size.width / 2; val w = 3.dp.toPx(); drawRect(t.raised, Offset(x - w / 2, 0f), Size(w, size.height)); val y = (1 - (v + 12) / 24) * size.height; val m = size.height / 2
        drawRect(t.processed, Offset(x - w / 2, minOf(y, m)), Size(w, kotlin.math.abs(y - m))); drawRect(t.line, Offset(x - 8.dp.toPx(), m), Size(16.dp.toPx(), 1.dp.toPx())); val kh = 10.dp.toPx(); val kw = 22.dp.toPx().coerceAtMost(size.width - 4); drawRoundRect(t.ink, Offset(x - kw / 2, (y - kh / 2).coerceIn(0f, size.height - kh)), Size(kw, kh), CornerRadius(2.dp.toPx()))
    }
    Num(hz, color = tone.faint, style = MaterialTheme.typography.labelSmall)
}

@Composable
private fun Parametric(p: Project, i: Int, set: (String, Float) -> Unit) = Column(Modifier.padding(top = 10.dp)) {
    val k = "peq$i."; val v = p.params; val on = v.value(k + "on") > 0.5f; val type = v.value(k + "type").toInt(); val f = v.value(k + "f")
    Row(verticalAlignment = Alignment.CenterVertically) { Text(tr("النطاق ${i + 1}", "Band ${i + 1}"), Modifier.weight(1f), style = MaterialTheme.typography.titleSmall); Num(if (f >= 1000) "${number(f / 1000, 2)} kHz" else "${number(f, 0)} Hz", color = tone.soft); Toggle(on, { set(k + "on", if (it) 1f else 0f) }, tr("النطاق ${i + 1}", "Band ${i + 1}")) }
    if (on) {
        Choices(listOf(tr("جرسي", "Bell"), tr("رف منخفض", "Low shelf"), tr("رف عال", "High shelf"), tr("تمرير عال", "High pass"), tr("تمرير منخفض", "Low pass"), tr("حز", "Notch")).mapIndexed { n, s -> n to s }, type, { set(k + "type", it.toFloat()) })
        Labelled(tr("التردد", "Frequency"), "${number(f, 0)} Hz") { Fader(log10(f / 20) / 3 * 300, 0f..300f, { set(k + "f", (20 * 1000f.pow(it / 300)).roundToInt().toFloat()) }, tr("التردد", "Frequency")) }
        if (type < 3) Labelled(tr("الكسب", "Gain"), "${number(v.value(k + "g"), 1)} dB") { Fader(v.value(k + "g"), -18f..18f, { set(k + "g", it) }, tr("الكسب", "Gain"), default = 0f, step = 0.5f) }
        Labelled(tr("العرض (Q)", "Width (Q)"), number(v.value(k + "q"), 1)) { Fader(v.value(k + "q"), 0.3f..12f, { set(k + "q", it) }, "Q", default = 1f, step = 0.1f) }
    }
    Rule(Modifier.padding(top = 8.dp))
}
