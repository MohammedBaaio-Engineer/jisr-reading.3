package com.safi.audio.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.safi.audio.Studio
import com.safi.audio.Overlay
import com.safi.audio.Tab
import com.safi.audio.data.ProjectSummary
import com.safi.audio.data.tr
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

val sidePad = 18.dp

@Composable
private fun Source(icon: ImageVector, title: String, onClick: () -> Unit, modifier: Modifier = Modifier) = Row(
    modifier.clip(RoundedCornerShape(6.dp)).border(1.dp, tone.line, RoundedCornerShape(6.dp)).background(tone.panel).clickable(role = Role.Button, onClick = onClick).heightIn(min = 60.dp).padding(horizontal = 14.dp, vertical = 12.dp),
    Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Icon(icon, null, Modifier.size(24.dp), tone.processed); Text(title, style = MaterialTheme.typography.titleSmall, maxLines = 2) }

@Composable
fun ImportSources(studio: Studio, pick: (PickRequest) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
    Primary(tr("بدء تنقية جديدة", "Start a new cleaning"), { pick(PickRequest()) }, Modifier.fillMaxWidth(), Icons.Rounded.GraphicEq)
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Source(Icons.Rounded.Mic, tr("تسجيل جديد", "New recording"), { studio.overlay = Overlay.Record }, Modifier.weight(1f))
        Source(Icons.Rounded.Movie, tr("استخراج من فيديو", "Extract from video"), { pick(PickRequest(video = true)) }, Modifier.weight(1f))
    }
}

@Composable
fun HomeScreen(studio: Studio, pick: (PickRequest) -> Unit) = Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = sidePad)) {
    Row(Modifier.fillMaxWidth().padding(top = 18.dp, bottom = 18.dp), verticalAlignment = Alignment.Bottom) {
        Text(tr("صافي", "Safi"), style = MaterialTheme.typography.headlineMedium); Spacer(Modifier.weight(1f)); Num("SAFI AUDIO", color = tone.faint, style = MaterialTheme.typography.labelMedium)
    }
    ImportSources(studio, pick)
    Heading(tr("استيراد ملف صوتي من", "Import audio from"))
    Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) {
        Place.entries.forEach { p -> OutlinedButton({ pick(PickRequest(place = p)) }, Modifier.heightIn(min = 46.dp), shape = RoundedCornerShape(5.dp), border = BorderStroke(1.dp, tone.line), colors = ButtonDefaults.outlinedButtonColors(contentColor = tone.ink), contentPadding = PaddingValues(horizontal = 14.dp)) { Text(tr(p.ar, p.en)) } }
    }
    if (studio.projects.isNotEmpty()) {
        Heading(tr("آخر الملفات", "Recent files")) { if (studio.projects.size > 4) TextButton({ studio.tab = Tab.Projects }) { Text(tr("كل المشاريع", "All projects"), color = tone.processed) } }
        studio.projects.take(4).forEach { ProjectRow(studio, it) }
    }
    Heading(tr("الصيغ المدعومة", "Supported formats"))
    Column(Modifier.fillMaxWidth()) {
        FormatLine(tr("صوت", "Audio"), "WAV  FLAC  MP3  M4A  AAC  OGG  OPUS"); FormatLine(tr("فيديو", "Video"), "MP4  MOV  MKV  WEBM  3GP"); FormatLine(tr("تصدير", "Export"), "WAV  FLAC  MP3  M4A  AAC  OGG")
    }
    Text(tr("كل المعالجة تجري داخل جهازك، ولا يُرفع أي تسجيل إلى الإنترنت.", "All processing happens on your device. Nothing is ever uploaded."), Modifier.padding(top = 18.dp, bottom = 28.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint)
}

@Composable private fun FormatLine(label: String, list: String) = Row(Modifier.fillMaxWidth().padding(vertical = 7.dp), Arrangement.spacedBy(16.dp)) { Text(label, Modifier.width(52.dp), style = MaterialTheme.typography.bodySmall, color = tone.faint); Num(list, color = tone.soft) }

@Composable
fun ProjectRow(studio: Studio, s: ProjectSummary, menu: (@Composable () -> Unit)? = null) {
    val wave by produceState(ShortArray(0), s.id, s.modified) { value = studio.thumbnail(s) }
    val date = remember(s.modified) { SimpleDateFormat("yyyy/MM/dd HH:mm", Locale.US).format(Date(s.modified)) }
    Column {
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp)).clickable(onClickLabel = tr("فتح المشروع", "Open project"), role = Role.Button) { studio.open(s.id) }.padding(vertical = 12.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
            Ltr { ThumbWave(wave, s.processed, Modifier.size(84.dp, 40.dp)) }
            Column(Modifier.weight(1f)) {
                Text(s.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) { Num(timecode((s.seconds * 1000).toLong(), 1000, false), color = tone.soft, style = MaterialTheme.typography.labelMedium); Num(s.format, color = tone.soft, style = MaterialTheme.typography.labelMedium); Num(date, color = tone.faint, style = MaterialTheme.typography.labelMedium) }
            }
            menu?.invoke()
        }
        Rule()
    }
}

@Composable
fun ProjectsScreen(studio: Studio, pick: (PickRequest) -> Unit) {
    var renaming by remember { mutableStateOf<ProjectSummary?>(null) }; var deleting by remember { mutableStateOf<ProjectSummary?>(null) }; var query by remember { mutableStateOf("") }
    LaunchedEffect(Unit) { studio.refresh() }
    LazyColumn(Modifier.fillMaxSize().padding(horizontal = sidePad)) {
        item { Text(tr("مشاريعي", "Projects"), Modifier.padding(top = 18.dp, bottom = 10.dp), style = MaterialTheme.typography.headlineMedium) }
        if (studio.projects.isEmpty()) item {
            Text(tr("يُحفظ كل ملف تستورده مشروعا هنا، بإعداداته وتعديلاته، وتستطيع متابعته في أي وقت.", "Every file you import is kept here as a project with its settings and edits, ready to continue."), Modifier.padding(bottom = 18.dp), color = tone.soft)
            ImportSources(studio, pick)
        }
        if (studio.projects.size > 6) item { OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth().padding(bottom = 8.dp), singleLine = true, leadingIcon = { Icon(Icons.Rounded.Search, null) }, placeholder = { Text(tr("ابحث باسم المشروع", "Search by name")) }) }
        items(studio.projects.filter { it.name.contains(query.trim(), true) }, key = { it.id }) { s ->
            ProjectRow(studio, s) {
                var open by remember { mutableStateOf(false) }
                Box {
                    IconAction(Icons.Rounded.MoreVert, tr("خيارات ${s.name}", "Options for ${s.name}"), { open = true })
                    DropdownMenu(open, { open = false }, containerColor = tone.raised) {
                        DropdownMenuItem({ Text(tr("متابعة التحرير", "Continue editing")) }, { open = false; studio.open(s.id, Tab.Edit) }); DropdownMenuItem({ Text(tr("إعادة التسمية", "Rename")) }, { open = false; renaming = s })
                        DropdownMenuItem({ Text(tr("إنشاء نسخة", "Duplicate")) }, { open = false; studio.duplicate(s.id) }); DropdownMenuItem({ Text(tr("حذف", "Delete"), color = tone.alert) }, { open = false; deleting = s })
                    }
                }
            }
        }
        item { Spacer(Modifier.height(24.dp)) }
    }
    renaming?.let { s -> NameDialog(tr("إعادة تسمية المشروع", "Rename project"), s.name, { renaming = null }) { studio.rename(s.id, it) } }
    deleting?.let { s -> Confirm(tr("حذف «${s.name}»؟", "Delete “${s.name}”?"), tr("يُحذف المشروع من التطبيق نهائيا مع تعديلاته (${Studio.bytes(s.bytes)}). الملف الذي استوردته منه يبقى في مكانه، أما التسجيلات التي أنشأتها داخل التطبيق فلن تبقى منها إلا النسخ التي صدّرتها.", "The project and its edits are permanently removed (${Studio.bytes(s.bytes)}). The file you imported stays where it is, but recordings made in this app survive only as exported copies."), tr("حذف", "Delete"), { deleting = null }, { studio.delete(s.id) }, true) }
}
