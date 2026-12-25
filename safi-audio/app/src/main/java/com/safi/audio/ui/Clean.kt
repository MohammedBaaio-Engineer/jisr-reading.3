package com.safi.audio.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.safi.audio.Overlay
import com.safi.audio.Studio
import com.safi.audio.Tab
import com.safi.audio.data.*
import com.safi.audio.engine.AiState
import kotlin.math.roundToInt

private val steps get() = listOf(tr("استيراد الملف", "Import"), tr("تحليل الصوت", "Analyse"), tr("التنقية الذكية", "Smart cleaning"), tr("المعاينة", "Preview"), tr("مقارنة الأصلي بالمعالج", "Compare"), tr("الضبط اليدوي", "Adjust"), tr("التحرير", "Edit"), tr("التصدير", "Export"))

/** Where the project stands in the eight-step path, and the shortcut to what comes next. */
@Composable
private fun Path(studio: Studio, p: Project) {
    val done = when { studio.liveExported != null -> 8; p.cursor > 0 && p.processed -> 7; p.processed && !p.stale -> 5; studio.preview != null -> 4; p.why.isNotEmpty() || p.params.keys.any { it.endsWith(".on") } -> 3; else -> 2 }
    val names = steps
    Column(Modifier.padding(bottom = 14.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(4.dp)) { names.forEachIndexed { i, _ -> Box(Modifier.weight(1f).height(3.dp).background(if (i < done) tone.processed else tone.line)) } }
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(if (done < 8) tr("الخطوة ${done + 1} من 8: ${names[done]}", "Step ${done + 1} of 8: ${names[done]}") else tr("اكتملت الخطوات الثماني", "All eight steps are complete"), Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = tone.soft)
        }
    }
}

@Composable
fun CleanScreen(studio: Studio, pick: (PickRequest) -> Unit) {
    val p = studio.project
    if (p == null) { NoProject(tr("تنقية الصوت", "Clean audio"), tr("اختر تسجيلا لتحليله، ثم أزل ضوضاءه وصداه واسمع النتيجة قبل حفظها.", "Choose a recording to analyse, then remove noise and echo and hear the result before saving."), studio, pick); return }
    val job by studio.job.collectAsState(); val pv = studio.preview; val st by studio.player.state.collectAsState(); val position = studio.player.position.collectAsState(); val pos = remember(position) { { position.value } }; val scrub = { f: Long, done: Boolean -> if (done || !studio.player.state.value.playing) studio.player.seek(f) }
    val source = pv?.timeline ?: studio.timeline; val available = pv != null || p.processed; val busy = job != null
    var ask by remember { mutableStateOf(false) }
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val wide = maxWidth >= 840.dp; val compact = maxHeight < 560.dp
        @Composable fun top() {
            ProjectTitle(studio, p); Path(studio, p)
            Ltr { MiniWave(source, studio.revision, st.processed && available, pos, Modifier.height(if (wide) 150.dp else 96.dp).background(tone.panel), scrub) }
            Row(Modifier.fillMaxWidth().heightIn(min = 34.dp).padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                if (pv != null) { Text(tr("معاينة ${pv.seconds.roundToInt()} ثانية، تتكرر", "${pv.seconds.roundToInt()} s preview, looping"), Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = tone.processed); TextButton({ studio.endPreview(true) }) { Text(tr("إنهاء المعاينة", "Close preview"), color = tone.ink) } }
                else Text(if (!p.processed) tr("الصوت الأصلي", "Original sound") else if (p.stale) tr("تغيرت الإعدادات بعد آخر معالجة", "Settings changed since the last render") else tr("الملف كامل ومعالج", "Whole file processed"), style = MaterialTheme.typography.labelMedium, color = if (p.processed && p.stale) tone.original else tone.faint)
            }
            if (studio.previewing) LinearProgressIndicator(Modifier.fillMaxWidth().height(2.dp), color = tone.processed, trackColor = tone.line)
            Findings(p)
            val auto = tr("تنقية ذكية تلقائية", "Smart automatic cleaning"); val m = Modifier.fillMaxWidth().padding(top = 16.dp)
            if (p.why.isEmpty()) Primary(auto, { studio.auto() }, m, Icons.Rounded.AutoFixHigh, !busy && !studio.previewing) else Secondary(auto, { studio.auto() }, m, Icons.Rounded.AutoFixHigh, !busy && !studio.previewing)
            Text(tr("يشغّل ما يحتاجه تسجيلك فقط، بشدة متحفظة، ثم يعرض معاينة قبل التطبيق.", "Turns on only what your recording needs, conservatively, then plays a preview before anything is applied."), Modifier.padding(top = 8.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
            if (p.why.isNotEmpty()) Reasons(p)
        }
        @Composable fun panel() {
            Heading(tr("الضبط اليدوي", "Manual controls")) { TextButton({ ask = true }) { Text(tr("إعادة ضبط الكل", "Reset all"), color = tone.ink) } }
            Modules.all.forEach { ModuleRow(studio, p, it) }; Spacer(Modifier.height(20.dp))
        }
        Column(Modifier.fillMaxSize()) {
            if (wide) Row(Modifier.weight(1f)) {
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) { top(); Spacer(Modifier.height(20.dp)) }
                Box(Modifier.width(1.dp).fillMaxHeight().background(tone.line)); Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) { panel() }
            } else Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) { top(); panel() }
            Transport(studio, source, available, compact)
            Box(Modifier.fillMaxWidth().background(tone.panel), Alignment.Center) { Row(Modifier.widthIn(max = 720.dp).fillMaxWidth().padding(start = 12.dp, end = 12.dp, bottom = 10.dp), Arrangement.spacedBy(10.dp)) {
                Secondary(tr("معاينة", "Preview"), { studio.startPreview() }, Modifier.weight(1f), Icons.Rounded.Hearing, !busy && !studio.previewing)
                if (p.stale) Primary(tr("تطبيق على الملف", "Apply to file"), { studio.apply() }, Modifier.weight(1.5f), Icons.Rounded.Check, !busy)
                else Primary(tr("متابعة إلى التحرير", "Continue to editing"), { studio.endPreview(true); studio.tab = Tab.Edit }, Modifier.weight(1.5f), enabled = !busy)
            } }
        }
    }
    if (ask) Confirm(tr("إعادة ضبط كل الوحدات؟", "Reset every module?"), tr("تعود الإعدادات إلى قيمها الأولى. الملف الأصلي والتعديلات لا تتأثر.", "All settings return to their defaults. The original and your edits are not affected."), tr("إعادة الضبط", "Reset"), { ask = false }, { studio.resetAll() })
}

@Composable
fun NoProject(title: String, body: String, studio: Studio, pick: (PickRequest) -> Unit) = Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) {
    Text(title, Modifier.padding(top = 18.dp, bottom = 6.dp), style = MaterialTheme.typography.headlineMedium); Text(body, Modifier.padding(bottom = 20.dp), color = tone.soft); ImportSources(studio, pick)
    if (studio.projects.isNotEmpty()) { Heading(tr("أو تابع مشروعا سابقا", "Or continue a project")); studio.projects.take(5).forEach { ProjectRow(studio, it) } }
}

@Composable
fun ProjectTitle(studio: Studio, p: Project, actions: @Composable RowScope.() -> Unit = {}) {
    var rename by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(p.name, Modifier.weight(1f).clickable(onClickLabel = tr("إعادة التسمية", "Rename")) { rename = true }.padding(vertical = 8.dp), style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
        actions(); IconAction(Icons.Rounded.SaveAlt, tr("تصدير", "Export"), { studio.endPreview(true); studio.player.pause(); studio.overlay = Overlay.Export }, tint = tone.processed)
    }
    if (rename) NameDialog(tr("إعادة تسمية المشروع", "Rename project"), p.name, { rename = false }) { studio.rename(p.id, it) }
}

/** What the analysis measured, in words. */
@Composable
private fun Findings(p: Project) {
    val a = p.assets.maxBy { it.frames }.analysis; if (a.isEmpty()) return
    fun v(k: String) = a[k] ?: 0f
    val snr = v("snr"); val t = v("t60")
    Column(Modifier.fillMaxWidth().padding(top = 10.dp).border(1.dp, tone.line, RoundedCornerShape(6.dp)).padding(horizontal = 14.dp, vertical = 6.dp)) {
        Finding(tr("الضوضاء", "Noise"), when { snr < 12 -> tr("عالية جدا", "Very high"); snr < 22 -> tr("واضحة", "Noticeable"); snr < 34 -> tr("خفيفة", "Light"); else -> tr("نظيف", "Clean") }, "SNR ${number(snr, 0)} dB", snr < 22)
        Finding(tr("الصدى", "Echo"), when { t > 0.8f -> tr("قوي", "Strong"); t > 0.38f -> tr("ملحوظ", "Noticeable"); else -> tr("قليل", "Low") }, null, t > 0.38f)
        if (v("hum") > 0.5f) Finding(tr("طنين كهربائي", "Electrical hum"), tr("موجود", "Present"), "${v("humHz").roundToInt()} Hz", true)
        if (v("clicks") > 45) Finding(tr("نقرات", "Clicks"), tr("موجودة", "Present"), "${v("clicks").roundToInt()} / min", true)
        if (v("clipped") > 0.5f) Finding(tr("تشوه بسبب ارتفاع التسجيل", "Clipping distortion"), tr("موجود", "Present"), null, true)
        Finding(tr("الجهارة", "Loudness"), when { v("lufs") < -21 -> tr("منخفضة", "Low"); v("lufs") > -12 -> tr("مرتفعة", "High"); else -> tr("مناسبة", "Suitable") }, "${number(v("lufs"), 1)} LUFS", v("lufs") < -21)
    }
}
@Composable private fun Finding(label: String, word: String, value: String?, bad: Boolean) = Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
    Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = tone.soft); value?.let { Num(it, color = tone.faint, style = MaterialTheme.typography.labelMedium) }; Text(word, style = MaterialTheme.typography.labelLarge, color = if (bad) tone.original else tone.ink)
}

@Composable
private fun Reasons(p: Project) {
    val w = p.why; fun n(k: String, d: Int = 0) = number(w[k] ?: 0f, d)
    val lines = buildList {
        if ("noise" in w) add(if (p.params.isOn("ai")) tr("عزل الكلام بالذكاء الاصطناعي، لأن الضوضاء مسموعة خلفه", "AI voice isolation, because noise is audible behind the speech") else tr("إزالة ضوضاء تقليدية تناسب مستوى الخلفية", "Classic noise reduction matched to the background level"))
        if ("reverb" in w) add(tr("تقليل الصدى، لأن ارتداد الغرفة ملحوظ", "Echo reduction, because the room is noticeable")); if ("hum" in w) add(tr("إزالة طنين الكهرباء عند ${n("hum")} هرتز", "Mains hum removal at ${n("hum")} Hz"))
        if ("rumble" in w) add(tr("ترشيح الاهتزاز أسفل نطاق الصوت", "Filtering rumble below the voice")); if ("click" in w) add(tr("إصلاح النقرات", "Click repair")); if ("declip" in w) add(tr("ترميم القمم المقصوصة", "Rebuilding clipped peaks"))
        if ("sib" in w) add(tr("تلطيف حروف الصفير", "Softening sibilance")); if ("dull" in w) add(tr("موازنة صوت مكتوم", "Balancing a muffled tone")); if ("loud" in w) add(tr("ضبط الجهارة إلى ${iso("-16 LUFS")}", "Setting loudness to -16 LUFS"))
    }
    Column(Modifier.padding(top = 14.dp)) {
        Text(if (lines.isEmpty()) tr("التسجيل جيد ولا يحتاج إلى تنقية", "The recording is good and needs no cleaning") else tr("ما اختارته التنقية الذكية", "What smart cleaning chose"), style = MaterialTheme.typography.titleSmall)
        lines.forEach { Row(Modifier.padding(top = 5.dp)) { Icon(Icons.Rounded.Check, null, Modifier.padding(top = 3.dp).size(16.dp), tone.processed); Spacer(Modifier.width(8.dp)); Text(it, style = MaterialTheme.typography.bodyMedium, color = tone.soft) } }
    }
}

@Composable
private fun ModuleRow(studio: Studio, p: Project, m: ModuleSpec) {
    var open by rememberSaveable(m.id) { mutableStateOf(false) }; val on = p.params.isOn(m.id); val turn by animateFloatAsState(if (open) 180f else 0f, label = "turn"); val name = tr(m.ar, m.en)
    Column {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.weight(1f).clip(RoundedCornerShape(4.dp)).clickable(role = Role.Button, onClickLabel = if (open) tr("طي", "Collapse") else tr("عرض الإعدادات", "Show settings")) { open = !open }.padding(vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.ExpandMore, null, Modifier.size(22.dp).rotate(turn), tone.faint); Spacer(Modifier.width(8.dp))
                Column(Modifier.weight(1f)) { Text(name, style = MaterialTheme.typography.titleSmall, color = if (on) tone.ink else tone.soft); if (!open && on && m.controls.isNotEmpty()) { val c = m.controls.first(); Text("${tr(c.ar, c.en)}: ${iso(unit(p.params.value(c.key), c))}", style = MaterialTheme.typography.bodySmall, color = tone.faint, maxLines = 1, overflow = TextOverflow.Ellipsis) } }
            }
            Toggle(on, { studio.enable(m.id, it) }, name)
        }
        AnimatedVisibility(open) {
            Column(Modifier.padding(start = 4.dp, end = 4.dp, bottom = 16.dp)) {
                Text(tr(m.hintAr, m.hintEn), style = MaterialTheme.typography.bodySmall, color = tone.faint)
                when (m.id) { "nr" -> NoiseHead(studio, p); "ai" -> AiHead(studio); "eq" -> EqHead(studio); "level", "comp", "loud" -> SpeechPresets(studio) }
                m.controls.forEach { ControlRow(studio, p, m, it) }
                TextButton({ studio.reset(m) }, contentPadding = PaddingValues(0.dp)) { Icon(Icons.Rounded.RestartAlt, null, Modifier.size(18.dp), tone.soft); Spacer(Modifier.width(6.dp)); Text(tr("إعادة ضبط هذه الوحدة", "Reset this module"), color = tone.soft) }
            }
        }
        Rule()
    }
}

fun unit(v: Float, c: Control) = when (c.unit) { "٪" -> "${v.roundToInt()}%"; "" -> number(v); ":1" -> "${number(v, 1)}:1"; else -> "${if (c.unit == "dB" && v > 0) "+" else ""}${number(v)} ${c.unit}" }

@Composable
fun ControlRow(studio: Studio, p: Project, m: ModuleSpec, c: Control) {
    val v = p.params.value(c.key); val on = p.params.isOn(m.id); val label = tr(c.ar, c.en); val set = { x: Float -> studio.set(if (!on) mapOf(c.key to x, m.onKey to 1f) else mapOf(c.key to x)) }
    when {
        c.toggle -> Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) { val ok = c.key != "nr.profile" || p.hasProfile; Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = if (ok) tone.soft else tone.faint); Toggle(v > 0.5f, { if (ok) set(if (it) 1f else 0f) else studio.say("التقط بصمة الضوضاء أولا", "Capture a noise profile first") }, label) }
        c.choices != null -> Column(Modifier.padding(top = 10.dp)) { Text(label, Modifier.padding(bottom = 6.dp), style = MaterialTheme.typography.bodyMedium, color = tone.soft); Choices(c.choices.map { it.first to tr(it.second, it.third) }, v, set) }
        else -> Labelled(label, unit(v, c)) { Fader(v, c.min..c.max, set, label, default = c.def, step = c.step, color = if (on) tone.processed else tone.faint) }
    }
}

@Composable
private fun NoiseHead(studio: Studio, p: Project) = Column(Modifier.padding(top = 10.dp)) {
    val v = p.params.value("nr.amount"); val levels = Modules.nrLevels
    Choices(levels.map { it.first to tr(it.second, it.third) } + (-1f to tr("مخصص", "Custom")), if (levels.any { it.first == v }) v else -1f, { if (it > 0) studio.set(mapOf("nr.amount" to it, "nr.on" to 1f)) })
    Spacer(Modifier.height(10.dp))
    Secondary(if (p.hasProfile) tr("إعادة التقاط بصمة الضوضاء", "Recapture noise profile") else tr("التقاط بصمة الضوضاء", "Capture noise profile"), { if (studio.selection == null || studio.preview != null) { studio.endPreview(true); studio.tab = Tab.Edit; studio.say("حدد في الموجة جزءا فيه ضوضاء بلا كلام، ثم اضغط «بصمة الضوضاء»", "Select a part with noise but no speech, then press Noise profile") } else studio.captureProfile() }, icon = Icons.Rounded.Fingerprint)
    Text(tr("تحتاج إلى نصف ثانية أو أكثر من الضوضاء وحدها.", "Needs half a second or more of noise alone."), Modifier.padding(top = 6.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
}

@Composable
private fun AiHead(studio: Studio) = Column(Modifier.padding(top = 10.dp)) {
    val s by studio.ai.collectAsState()
    when (val a = s) {
        is AiState.Unavailable -> Note(a.reason, color = tone.alert)
        is AiState.Ready -> { Note(tr("جاهز. سرعته على جهازك نحو ${number(a.speed, 1)}× من زمن التسجيل.", "Ready. Runs at about ${number(a.speed, 1)}× real time on this device."), color = tone.processed); if (a.speed < 1) Text(tr("سيستغرق أطول من مدة التسجيل نفسه. إزالة الضوضاء التقليدية أسرع على هذا الجهاز.", "This takes longer than the recording itself. Classic noise reduction is faster on this device."), Modifier.padding(top = 6.dp), style = MaterialTheme.typography.bodySmall, color = tone.original) }
        AiState.Loading -> Text(tr("يُحمّل النموذج ويقيس سرعة الجهاز…", "Loading the model and measuring speed…"), style = MaterialTheme.typography.bodyMedium, color = tone.soft)
        AiState.Idle -> LaunchedEffect(Unit) { studio.prepareAi() }
    }
    Spacer(Modifier.height(10.dp)); Secondary(tr("مقارنة بالمعالجة التقليدية", "Compare with classic processing"), { studio.compareEngines() }, icon = Icons.Rounded.CompareArrows, enabled = s is AiState.Ready && !studio.previewing)
}

@Composable private fun EqHead(studio: Studio) = Secondary(tr("فتح المعادل الصوتي", "Open the equalizer"), { studio.overlay = Overlay.Equalizer }, Modifier.padding(vertical = 10.dp), Icons.Rounded.Equalizer)

@Composable
private fun SpeechPresets(studio: Studio) = Column(Modifier.padding(top = 10.dp)) {
    Text(tr("إعدادات جاهزة للكلام", "Speech presets"), Modifier.padding(bottom = 6.dp), style = MaterialTheme.typography.bodyMedium, color = tone.soft)
    val now = studio.project?.params ?: emptyMap(); Choices(Modules.speechPresets.map { it to tr(it.ar, it.en) }, Modules.speechPresets.firstOrNull { q -> q.values.all { (k, v) -> now.value(k) == v } }, { studio.set(it.values) })
}
