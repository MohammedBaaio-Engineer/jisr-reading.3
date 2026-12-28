import 'package:material_ui/material_ui.dart';

/// ألوان المحرر: رماديات محايدة حتى لا تؤثر على الحكم على ألوان الفيديو،
/// ولون واحد للتحديد والأفعال الرئيسية.
abstract final class AppColors {
  static const background = Color(0xFF000000);
  static const surface = Color(0xFF161616);
  static const raised = Color(0xFF242424);
  static const line = Color(0xFF383838);
  static const text = Color(0xFFF2F2F2);
  static const dim = Color(0xFF9A9A9A);
  static const accent = Color(0xFFFFC22E);

  /// مسارات الخط الزمني.
  static const imageTrack = Color(0xFF3E4C63);
  static const soundTrack = Color(0xFF1F6B4F);
}

/// خط النظام في أندرويد؛ يُذكر صراحة حيث لا يُورَّث من السمة.
const appFont = 'Roboto';

ThemeData appTheme() {
  const scheme = ColorScheme.dark(
    primary: AppColors.accent,
    onPrimary: Colors.black,
    secondary: AppColors.accent,
    onSecondary: Colors.black,
    secondaryContainer: Color(0xFF4A3B12),
    onSecondaryContainer: AppColors.accent,
    surface: AppColors.background,
    onSurface: AppColors.text,
    onSurfaceVariant: AppColors.dim,
    surfaceContainerLowest: AppColors.background,
    surfaceContainerLow: AppColors.surface,
    surfaceContainer: AppColors.surface,
    surfaceContainerHigh: AppColors.raised,
    surfaceContainerHighest: AppColors.raised,
    outline: Color(0xFF5A5A5A),
    outlineVariant: AppColors.line,
    error: Color(0xFFFF6B5E),
    inverseSurface: Color(0xFF333333),
    onInverseSurface: AppColors.text,
  );
  final button = RoundedRectangleBorder(borderRadius: BorderRadius.circular(6));
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.background,
    splashFactory: InkRipple.splashFactory,
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.background,
      surfaceTintColor: Colors.transparent,
      toolbarHeight: 52,
      titleTextStyle: TextStyle(
        fontFamily: appFont,
        color: AppColors.text,
        fontSize: 16,
        fontWeight: FontWeight.w600,
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        shape: button,
        textStyle: const TextStyle(
          fontFamily: appFont,
          fontSize: 14,
          fontWeight: FontWeight.w700,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: button,
        foregroundColor: AppColors.text,
        backgroundColor: AppColors.raised,
        side: BorderSide.none,
      ),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: SegmentedButton.styleFrom(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        side: const BorderSide(color: AppColors.line),
        foregroundColor: AppColors.text,
        backgroundColor: AppColors.surface,
        selectedBackgroundColor: AppColors.accent,
        selectedForegroundColor: Colors.black,
      ),
    ),
    sliderTheme: const SliderThemeData(
      trackHeight: 2,
      activeTrackColor: AppColors.text,
      inactiveTrackColor: AppColors.line,
      thumbColor: AppColors.text,
      thumbShape: RoundSliderThumbShape(enabledThumbRadius: 8),
    ),
    chipTheme: ChipThemeData(
      showCheckmark: false,
      backgroundColor: AppColors.raised,
      selectedColor: AppColors.accent,
      side: BorderSide.none,
      shape: button,
      labelStyle: WidgetStateTextStyle.resolveWith(
        (s) => TextStyle(
          fontFamily: appFont,
          fontSize: 13,
          color: s.contains(WidgetState.selected)
              ? Colors.black
              : AppColors.text,
        ),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: AppColors.raised,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
  );
}
