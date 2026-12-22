package com.safi.audio

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.Crossfade
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.content.IntentCompat
import com.safi.audio.data.tr
import com.safi.audio.ui.*
import com.safi.audio.work.JobState

class MainActivity : ComponentActivity() {
    private val studio by viewModels<Studio>()

    override fun onCreate(state: Bundle?) {
        super.onCreate(state); enableEdgeToEdge()
        if (state == null) incoming(intent)
        setContent { SafiTheme(studio.settings) { Bars(); Root(studio) } }
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); incoming(intent) }

    /** Audio shared from, or opened by, another app. */
    private fun incoming(i: Intent?) {
        val u: Uri? = when (i?.action) { Intent.ACTION_SEND -> IntentCompat.getParcelableExtra(i, Intent.EXTRA_STREAM, Uri::class.java); Intent.ACTION_VIEW -> i.data; else -> null }
        u?.let { studio.pick(it) }
    }

    @Composable private fun Bars() { val t = tone; LaunchedEffect(t.dark) { val clear = android.graphics.Color.TRANSPARENT; val b = if (t.dark) SystemBarStyle.dark(clear) else SystemBarStyle.light(clear, t.ink.toArgb()); enableEdgeToEdge(b, b) } }
}

private data class Item(val tab: Tab, val icon: ImageVector, val label: String)

@Composable
fun Root(studio: Studio) {
    val items = listOf(Item(Tab.Home, Icons.Rounded.Home, tr("الرئيسية", "Home")), Item(Tab.Clean, Icons.Rounded.GraphicEq, tr("تنقية الصوت", "Clean")), Item(Tab.Edit, Icons.Rounded.ContentCut, tr("تحرير الصوت", "Edit")), Item(Tab.Projects, Icons.Rounded.Folder, tr("مشاريعي", "Projects")), Item(Tab.Settings, Icons.Rounded.Settings, tr("الإعدادات", "Settings")))
    val snack = remember { SnackbarHostState() }; val job by studio.job.collectAsState()
    val missing = { studio.say("لا يوجد مدير ملفات على هذا الجهاز", "No file manager on this device") }
    val pick = rememberPicker({ studio.pick(it) }, missing); val merge = rememberPicker({ studio.pick(it, true) }, missing)
    val notify = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    // Asked once, when the first long job starts, so that progress can be shown outside the app.
    val ctx = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(job != null) { if (job != null && Build.VERSION.SDK_INT >= 33) { val sp = ctx.getSharedPreferences("settings", 0); if (!sp.getBoolean("asked", false)) { sp.edit().putBoolean("asked", true).apply(); notify.launch(Manifest.permission.POST_NOTIFICATIONS) } } }
    LaunchedEffect(studio.message) { studio.message?.let { m -> snack.showSnackbar(m, duration = if (m.length > 60) SnackbarDuration.Long else SnackbarDuration.Short); if (studio.message == m) studio.message = null } }
    BackHandler(studio.tab != Tab.Home && studio.overlay == Overlay.None) { if (studio.preview != null) studio.endPreview(true) else studio.tab = Tab.Home }

    Box(Modifier.fillMaxSize().background(tone.ground)) {
        BoxWithConstraints(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))) {
            val rail = maxWidth >= 600.dp
            val go = { t: Tab -> if (t != studio.tab) { if (t != Tab.Clean) studio.endPreview(true); studio.tab = t } }
            @Composable fun body(m: Modifier) = Column(m) {
                Box(Modifier.weight(1f)) { Crossfade(studio.tab, label = "tab") { t -> CompositionLocalProvider(LocalContentColor provides tone.ink) { when (t) { Tab.Home -> HomeScreen(studio, pick); Tab.Clean -> CleanScreen(studio, pick); Tab.Edit -> EditorScreen(studio, { merge(PickRequest()) }, pick); Tab.Projects -> ProjectsScreen(studio, pick); Tab.Settings -> SettingsScreen(studio) } } } }
                AnimatedVisibility(job != null && studio.overlay == Overlay.None) { job?.let { JobBar(it, studio::cancelJob) } }
            }
            if (rail) Row(Modifier.fillMaxSize()) {
                NavigationRail(containerColor = tone.panel, windowInsets = WindowInsets(0)) { Spacer(Modifier.weight(1f)); items.forEach { i -> NavigationRailItem(studio.tab == i.tab, { go(i.tab) }, { Icon(i.icon, null) }, label = { Text(i.label, style = MaterialTheme.typography.labelSmall) }, colors = NavigationRailItemDefaults.colors(tone.processed, tone.processed, tone.raised, tone.soft, tone.soft)) }; Spacer(Modifier.weight(1f)) }
                body(Modifier.weight(1f).navigationBarsPadding())
            } else Column(Modifier.fillMaxSize()) {
                body(Modifier.weight(1f)); Rule()
                NavigationBar(containerColor = tone.panel, tonalElevation = 0.dp) { items.forEach { i -> NavigationBarItem(studio.tab == i.tab, { go(i.tab) }, { Icon(i.icon, null) }, label = { Text(i.label, style = MaterialTheme.typography.labelSmall, maxLines = 1) }, colors = NavigationBarItemDefaults.colors(tone.processed, tone.processed, tone.raised, tone.soft, tone.soft)) } }
            }
        }
        AnimatedContent(studio.overlay, transitionSpec = { (fadeIn() + slideInVertically { it / 12 }) togetherWith (fadeOut() + slideOutVertically { it / 12 }) }, label = "page") { o ->
            when (o) { Overlay.None -> Spacer(Modifier); Overlay.Record -> RecordPage(studio); Overlay.Export -> ExportPage(studio); Overlay.Equalizer -> EqualizerPage(studio); Overlay.Info -> InfoPage(studio); Overlay.Compare -> ComparePage(studio) }
        }
        if (studio.overlay != Overlay.None) job?.let { Box(Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars)) { JobBar(it, studio::cancelJob) } }
        SnackbarHost(snack, Modifier.align(Alignment.TopCenter).windowInsetsPadding(WindowInsets.safeDrawing).padding(top = 56.dp)) { d -> Snackbar(Modifier.padding(12.dp).semantics { liveRegion = LiveRegionMode.Polite }, containerColor = tone.ink, contentColor = tone.ground, shape = MaterialTheme.shapes.small) { Text(d.visuals.message, style = MaterialTheme.typography.bodyMedium) } }
    }
}

@Composable
private fun JobBar(j: JobState, cancel: () -> Unit) = Column(Modifier.fillMaxWidth().background(tone.raised)) {
    LinearProgressIndicator({ j.progress }, Modifier.fillMaxWidth().height(3.dp), color = tone.processed, trackColor = tone.line, drawStopIndicator = {}, gapSize = 0.dp)
    Row(Modifier.fillMaxWidth().padding(start = 18.dp, end = 8.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        val spent = System.currentTimeMillis() - j.startedAt; val left = if (j.progress > 0.04f && spent > 2500) (spent / j.progress * (1 - j.progress)).toLong() else -1
        Column(Modifier.weight(1f)) { Text(j.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis); Text(listOfNotNull(j.stage.takeIf { it.isNotBlank() }, if (left >= 0) tr("بقي نحو ", "About ") + "\u200E" + timecode(left, 1000, false) + "\u200E" + tr("", " left") else null).joinToString("، ".takeIf { com.safi.audio.data.Lang.arabic } ?: ", "), style = MaterialTheme.typography.bodySmall, color = tone.soft, maxLines = 1, overflow = TextOverflow.Ellipsis) }
        Num("${(j.progress * 100).toInt()}%", Modifier.padding(horizontal = 10.dp)); TextButton(cancel) { Text(tr("إلغاء", "Cancel"), color = tone.alert) }
    }
}
