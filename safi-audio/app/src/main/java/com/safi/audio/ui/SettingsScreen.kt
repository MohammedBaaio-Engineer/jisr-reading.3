package com.safi.audio.ui

import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import com.safi.audio.BuildConfig
import com.safi.audio.Studio
import com.safi.audio.data.*
import com.safi.audio.engine.AiState
import com.safi.audio.engine.Formats
import com.safi.audio.engine.Native
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Composable private fun Label(text: String) = Text(text, Modifier.padding(top = 16.dp, bottom = 8.dp), style = MaterialTheme.typography.bodyMedium, color = tone.soft)

@Composable
fun SettingsScreen(studio: Studio) {
    val s = studio.settings; val c = LocalContext.current; val ai by studio.ai.collectAsState(); var page by remember { mutableStateOf<String?>(null) }
    val used by produceState(-1L to -1L, studio.message, studio.projects) { value = withContext(Dispatchers.IO) { studio.store.totalBytes() to c.cacheDir.walk().filter { it.isFile }.sumOf { it.length() } } }
    val tree = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u -> if (u != null) { runCatching { c.contentResolver.takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) }; s.updateFolder(u.toString()) } }
    Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) { Column(Modifier.widthIn(max = 640.dp).fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) {
        Text(tr("الإعدادات", "Settings"), Modifier.padding(top = 18.dp), style = MaterialTheme.typography.headlineMedium)
        Heading(tr("المظهر", "Appearance")); Choices(listOf(true to "العربية", false to "English"), s.arabic, s::updateLanguage)
        Label(tr("السمة", "Theme")); Choices(listOf(ThemeMode.Dark to tr("داكن", "Dark"), ThemeMode.Light to tr("فاتح", "Light"), ThemeMode.System to tr("حسب الجهاز", "System")), s.theme, s::updateTheme)
        Heading(tr("التصدير الافتراضي", "Export defaults")); Choices(Formats.all.map { it to it.uppercase() }, s.format, s::updateFormat, latin = true)
        Label(tr("معدل العينات", "Sample rate")); Choices(listOf(16000, 32000, 44100, 48000, 96000).map { it to kHz(it) }, s.rate, s::updateRate, latin = true)
        Label(tr("معدل البت للصيغ المضغوطة", "Bitrate for compressed formats")); Choices(listOf(96, 128, 192, 256, 320).map { it to "$it kbps" }, s.kbps, s::updateKbps, latin = true)
        Label(tr("مجلد الحفظ", "Save folder")); Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Secondary(s.folder?.let { runCatching { DocumentsContract.getTreeDocumentId(Uri.parse(it)).substringAfter(':').ifBlank { tr("التخزين الداخلي", "Internal storage") } }.getOrNull() } ?: tr("السؤال في كل مرة", "Ask every time"), { runCatching { tree.launch(null) } }, Modifier.weight(1f), Icons.Rounded.Folder)
            if (s.folder != null) IconAction(Icons.Rounded.Close, tr("إلغاء المجلد الافتراضي", "Clear default folder"), { s.updateFolder(null) })
        }
        Heading(tr("المعالجة", "Processing")); Labelled(tr("شدة إزالة الضوضاء في المشاريع الجديدة", "Noise reduction for new projects"), "${s.nrAmount.toInt()}%") { Fader(s.nrAmount, 0f..100f, s::updateNr, tr("شدة إزالة الضوضاء", "Noise reduction"), default = 58f) }
        Label(tr("جودة التنقية الذكية", "Smart cleaning quality")); Choices(listOf(Quality.High to tr("عالية، بالذكاء الاصطناعي", "High, with AI"), Quality.Light to tr("خفيفة وأسرع", "Light and faster")), s.quality, s::updateQuality)
        Label(tr("أداء الجهاز", "Performance")); Choices(listOf(Performance.Saver to tr("توفير البطارية", "Battery saver"), Performance.Balanced to tr("متوازن", "Balanced"), Performance.Max to tr("أقصى سرعة", "Fastest")), s.performance, s::updatePerformance)
        Heading(tr("نموذج الذكاء الاصطناعي", "AI model")); Fact(tr("النموذج", "Model"), "DeepFilterNet3"); Rule(); Fact(tr("الترخيص", "Licence"), "MIT / Apache-2.0"); Rule(); Fact(tr("المشغّل", "Runtime"), "ONNX Runtime " + remember { runCatching { Native.runtimeVersion() }.getOrDefault("—") }); Rule()
        when (val a = ai) { is AiState.Ready -> Fact(tr("السرعة على هذا الجهاز", "Speed on this device"), "${number(a.speed, 1)}×"); is AiState.Unavailable -> Note(a.reason, Modifier.padding(top = 10.dp), tone.alert); AiState.Loading -> Fact(tr("الحالة", "Status"), tr("يُحمّل", "Loading")); AiState.Idle -> TextButton({ studio.prepareAi() }, contentPadding = PaddingValues(0.dp)) { Text(tr("فحص توافق الجهاز", "Check device compatibility"), color = tone.processed) } }
        Heading(tr("التخزين", "Storage")); Fact(tr("المشاريع", "Projects"), if (used.first >= 0) Studio.bytes(used.first) else "…"); Rule(); Fact(tr("الملفات المؤقتة", "Temporary files"), if (used.second >= 0) Studio.bytes(used.second) else "…"); Secondary(tr("إفراغ الملفات المؤقتة", "Clear temporary files"), { studio.clearCache() }, Modifier.fillMaxWidth().padding(top = 8.dp), Icons.Rounded.CleaningServices)
        Heading(tr("حول التطبيق", "About")); Fact(tr("الإصدار", "Version"), BuildConfig.VERSION_NAME); Rule()
        listOf("guide" to tr("دليل الاستخدام", "User guide"), "licences" to tr("التراخيص", "Licences")).forEach { (k, l) -> Row(Modifier.fillMaxWidth().clickable { page = k }.heightIn(min = 50.dp), verticalAlignment = Alignment.CenterVertically) { Text(l, Modifier.weight(1f)) }; Rule() }
        Text(tr("يعمل صافي دون إنترنت بالكامل، ولا يطلب إذن الاتصال بالشبكة أصلا.", "Safi works entirely offline and does not even request network permission."), Modifier.padding(vertical = 20.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
    } }
    page?.let { k -> androidx.compose.ui.window.Dialog({ page = null }, androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false)) { Page(if (k == "guide") tr("دليل الاستخدام", "User guide") else tr("التراخيص", "Licences"), { page = null }) {
        val text = remember(k, s.arabic) { runCatching { c.assets.open(if (k == "guide") (if (s.arabic) "guide-ar.txt" else "guide-en.txt") else "licences.txt").bufferedReader().readText() }.getOrDefault("") }
        if (k == "guide") text.trim().split("\n\n").forEach { b -> if (b.startsWith("# ")) Heading(b.drop(2)) else Text(b, Modifier.padding(bottom = 8.dp), color = tone.soft) }
        else text.trim().split("\n\n").forEach { b -> Text(b, Modifier.fillMaxWidth().padding(top = 12.dp), style = MaterialTheme.typography.bodySmall.copy(textDirection = TextDirection.Ltr, textAlign = androidx.compose.ui.text.style.TextAlign.Left), color = tone.soft) }
    } } }
}
