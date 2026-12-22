package com.safi.audio.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.safi.audio.Studio
import com.safi.audio.data.tr
import com.safi.audio.engine.Timeline
import kotlinx.coroutines.flow.map

/** The one control the whole app is built around: flips between the untouched and the cleaned sound at the same instant. */
@Composable
fun AbSwitch(processed: Boolean, available: Boolean, onPick: (Boolean) -> Unit, modifier: Modifier = Modifier) = Row(modifier.height(48.dp).clip(RoundedCornerShape(6.dp)).border(1.dp, tone.line, RoundedCornerShape(6.dp)).background(tone.ground)) {
    @Composable fun half(on: Boolean, text: String, c: Color, enabled: Boolean, click: () -> Unit) {
        val bg by animateColorAsState(if (on) c else Color.Transparent, label = "ab"); val fg by animateColorAsState(if (!enabled) tone.faint else if (on) (if (tone.dark) Color(0xFF14100A) else Color.White) else tone.soft, label = "abt")
        Box(Modifier.weight(1f).fillMaxHeight().background(bg).selectable(on, enabled, Role.RadioButton, onClick = click), Alignment.Center) { Text(text, style = MaterialTheme.typography.titleSmall, color = fg, maxLines = 1) }
    }
    half(!processed || !available, tr("الأصلي", "Original"), tone.original, true) { onPick(false) }
    half(processed && available, tr("المعالج", "Processed"), tone.processed, available) { onPick(true) }
}

/** Playback bar shared by cleaning and editing. */
@Composable
fun Transport(studio: Studio, source: Timeline?, available: Boolean, compact: Boolean = false, modifier: Modifier = Modifier) {
    val st by studio.player.state.collectAsState(); val rate = source?.rate ?: 48000; var more by remember { mutableStateOf(false) }
    val pos by remember(studio.player, rate) { studio.player.position.map { it / (rate / 20) } }.collectAsState(0L)
    val p = studio.player
    val on = source != null
    @Composable fun playButton(size: Int) = FilledIconButton({ p.toggle() }, Modifier.size(size.dp), on, RoundedCornerShape(8.dp), IconButtonDefaults.filledIconButtonColors(tone.ink, tone.ground, tone.raised, tone.faint)) {
        Icon(if (st.playing) Icons.Rounded.Pause else Icons.Rounded.PlayArrow, if (st.playing) tr("إيقاف مؤقت", "Pause") else tr("تشغيل", "Play"), Modifier.size(32.dp))
    }
    @Composable fun moreButton() = IconAction(Icons.Rounded.Tune, tr("السرعة والصوت", "Speed and volume"), { more = true }, enabled = on)
    Column(modifier.fillMaxWidth().background(tone.panel), horizontalAlignment = Alignment.CenterHorizontally) {
        Rule()
        // Small screens: one row; the waveform itself is the seek control.
        if (compact) Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) { playButton(48); AbSwitch(st.processed, available, p::setProcessed, Modifier.weight(1f)); IconAction(Icons.Rounded.Stop, tr("إيقاف", "Stop"), p::stop, enabled = on); moreButton() }
        else Column(Modifier.widthIn(max = 720.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp).padding(top = 10.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            AbSwitch(st.processed, available, p::setProcessed, Modifier.weight(1f))
            Num(timecode(pos * (rate / 20), rate, false) + " / " + timecode(source?.frames ?: 0, rate, false), color = tone.soft)
        }
        Ltr {
            Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                moreButton()
                IconAction(Icons.Rounded.Replay5, tr("رجوع 5 ثوان", "Back 5 seconds"), { p.skip(-5) }, enabled = on)
                playButton(56)
                IconAction(Icons.Rounded.Forward5, tr("تقديم 5 ثوان", "Forward 5 seconds"), { p.skip(5) }, enabled = on)
                IconAction(Icons.Rounded.Stop, tr("إيقاف", "Stop"), p::stop, enabled = on)
            }
        }
        }
    }
    if (more) AlertDialog({ more = false }, { TextButton({ more = false }) { Text(tr("تم", "Done"), color = tone.processed) } }, containerColor = tone.panel, shape = RoundedCornerShape(8.dp),
        title = { Text(tr("التشغيل", "Playback"), style = MaterialTheme.typography.titleLarge) }, text = {
            Column {
                Text(tr("السرعة، للاستماع فقط", "Speed, for listening only"), style = MaterialTheme.typography.bodyMedium, color = tone.soft); Spacer(Modifier.height(8.dp))
                Choices(listOf(0.5f, 0.75f, 1f, 1.25f, 1.5f, 2f).map { it to "${number(it, if (it % 1 == 0f) 0 else if (it * 10 % 1 == 0f) 1 else 2)}×" }, st.speed, p::setSpeed, latin = true)
                Labelled(tr("مستوى الاستماع", "Listening volume"), "${(st.volume * 100).toInt()}%") { Fader(st.volume * 100, 0f..100f, { p.setVolume(it / 100) }, tr("مستوى الاستماع", "Listening volume"), default = 100f) }
                Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(tr("مقارنة بجهارة متساوية", "Loudness-matched comparison"), Modifier.weight(1f)); Toggle(st.matchDb != null, { studio.toggleMatch() }, tr("مقارنة بجهارة متساوية", "Loudness-matched comparison"))
                }
                Text(tr("يخفض النسخة الأعلى صوتا أثناء الاستماع، حتى لا تبدو أفضل لمجرد أنها أعلى.", "Lowers the louder version while listening, so it does not seem better just for being louder."), style = MaterialTheme.typography.bodySmall, color = tone.faint)
            }
        })
}
