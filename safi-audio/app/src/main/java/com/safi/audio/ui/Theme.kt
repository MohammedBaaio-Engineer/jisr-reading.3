package com.safi.audio.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.safi.audio.R
import com.safi.audio.data.Settings
import com.safi.audio.data.ThemeMode

/** Two signal colours carry meaning everywhere: amber is always the original, green is always the processed sound. */
data class Tone(
    val dark: Boolean, val ground: Color, val panel: Color, val raised: Color, val line: Color, val ink: Color, val soft: Color, val faint: Color,
    val original: Color, val processed: Color, val onProcessed: Color, val alert: Color,
)

private val Dark = Tone(true, Color(0xFF0E1213), Color(0xFF151B1C), Color(0xFF1E2627), Color(0xFF2B3536), Color(0xFFECEFEA), Color(0xFFA3AFAC), Color(0xFF6E7B79), Color(0xFFE2A84B), Color(0xFF4CC3A0), Color(0xFF06231B), Color(0xFFF0705F))
private val Light = Tone(false, Color(0xFFF2F3EF), Color(0xFFFBFBF9), Color(0xFFE6E9E3), Color(0xFFCFD5CE), Color(0xFF152220), Color(0xFF4D5B58), Color(0xFF7B8784), Color(0xFF9A6206), Color(0xFF0B7A5E), Color(0xFFFFFFFF), Color(0xFFBE3A2B))

val LocalTone = staticCompositionLocalOf { Dark }
val tone: Tone @Composable get() = LocalTone.current

val Plex = FontFamily(Font(R.font.plex_arabic_regular), Font(R.font.plex_arabic_medium, FontWeight.Medium), Font(R.font.plex_arabic_semibold, FontWeight.SemiBold), Font(R.font.plex_arabic_bold, FontWeight.Bold))

private fun st(size: Int, line: Int, w: FontWeight = FontWeight.Normal) = TextStyle(fontFamily = Plex, fontSize = size.sp, lineHeight = line.sp, fontWeight = w)
private val Type = Typography(
    headlineMedium = st(26, 38, FontWeight.Bold), titleLarge = st(20, 30, FontWeight.SemiBold), titleMedium = st(16, 25, FontWeight.SemiBold), titleSmall = st(14, 22, FontWeight.Medium),
    bodyLarge = st(16, 26), bodyMedium = st(14, 23), bodySmall = st(12, 20), labelLarge = st(14, 20, FontWeight.Medium), labelMedium = st(12, 18, FontWeight.Medium), labelSmall = st(11, 16, FontWeight.Medium),
)
/** Time codes and values: tabular digits so that running numbers do not jitter. */
val Digits = TextStyle(fontFamily = Plex, fontFeatureSettings = "tnum", fontWeight = FontWeight.Medium)

@Composable
fun SafiTheme(settings: Settings, content: @Composable () -> Unit) {
    val dark = when (settings.theme) { ThemeMode.Dark -> true; ThemeMode.Light -> false; ThemeMode.System -> isSystemInDarkTheme() }
    val t = if (dark) Dark else Light
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(
        primary = t.processed, onPrimary = t.onProcessed, background = t.ground, onBackground = t.ink, surface = t.panel, onSurface = t.ink, surfaceVariant = t.raised, onSurfaceVariant = t.soft,
        surfaceContainer = t.panel, surfaceContainerHigh = t.raised, surfaceContainerHighest = t.raised, surfaceContainerLow = t.panel, outline = t.line, outlineVariant = t.line, error = t.alert,
        secondaryContainer = t.raised, onSecondaryContainer = t.ink, inverseSurface = t.ink, inverseOnSurface = t.ground, inversePrimary = t.processed,
    )
    MaterialTheme(scheme, Shapes(RoundedCornerShape(3.dp), RoundedCornerShape(4.dp), RoundedCornerShape(6.dp), RoundedCornerShape(8.dp), RoundedCornerShape(10.dp)), Type) {
        CompositionLocalProvider(LocalTone provides t, LocalLayoutDirection provides if (settings.arabic) LayoutDirection.Rtl else LayoutDirection.Ltr, content = content)
    }
}
