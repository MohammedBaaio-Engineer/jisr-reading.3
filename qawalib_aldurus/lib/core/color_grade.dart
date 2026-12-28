import '../models/effects.dart';

/// يحوّل أشرطة التلوين إلى مصفوفة 3×3 وإزاحة سطوع، تُستخدم في المعاينة
/// (ColorFilter) وفي التصدير (colorchannelmixer + lutrgb).
class ColorGrade {
  const ColorGrade(this.m, this.offset);

  /// صفوف R ثم G ثم B.
  final List<double> m;

  /// إزاحة تضاف إلى كل قناة على مقياس 0..255.
  final double offset;

  bool get isIdentity =>
      offset == 0 &&
      m[0] == 1 &&
      m[4] == 1 &&
      m[8] == 1 &&
      m[1] == 0 &&
      m[2] == 0 &&
      m[3] == 0 &&
      m[5] == 0 &&
      m[6] == 0 &&
      m[7] == 0;

  factory ColorGrade.from(Effects e) {
    if (e.temperature == 0 &&
        e.saturation == 0 &&
        e.brightness == 0 &&
        e.sepia == 0) {
      return const ColorGrade([1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
    }
    // عند -1 أبيض وأسود، وعند +1 تشبّع 1.75 (المعاملات تبقى ضمن حدّ FFmpeg وهو 2).
    final s = e.saturation <= 0 ? 1 + e.saturation : 1 + 0.75 * e.saturation;
    const lr = 0.2126, lg = 0.7152, lb = 0.0722;
    final sat = [
      lr + (1 - lr) * s, lg * (1 - s), lb * (1 - s), //
      lr * (1 - s), lg + (1 - lg) * s, lb * (1 - s),
      lr * (1 - s), lg * (1 - s), lb + (1 - lb) * s,
    ];
    const sepiaFull = [
      0.393, 0.769, 0.189, //
      0.349, 0.686, 0.168,
      0.272, 0.534, 0.131,
    ];
    final p = e.sepia;
    final sep = [
      for (var i = 0; i < 9; i++) (i % 4 == 0 ? 1 - p : 0.0) + sepiaFull[i] * p,
    ];
    final t = e.temperature;
    final gain = [1 + 0.15 * t, 1 + 0.02 * t, 1 - 0.15 * t];
    final m = List<double>.filled(9, 0);
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        var v = 0.0;
        for (var k = 0; k < 3; k++) {
          v += sep[r * 3 + k] * sat[k * 3 + c];
        }
        m[r * 3 + c] = (v * gain[r]).clamp(-2.0, 2.0);
      }
    }
    return ColorGrade(m, (e.brightness * 80).roundToDouble());
  }

  /// مصفوفة 4×5 لـ ColorFilter.matrix.
  List<double> toFlutterMatrix() => [
    m[0], m[1], m[2], 0, offset, //
    m[3], m[4], m[5], 0, offset,
    m[6], m[7], m[8], 0, offset,
    0, 0, 0, 1, 0,
  ];

  /// سلسلة مرشّحات FFmpeg المكافئة.
  String toFfmpeg() {
    String f(double v) => v.toStringAsFixed(4);
    final mixer =
        'colorchannelmixer='
        'rr=${f(m[0])}:rg=${f(m[1])}:rb=${f(m[2])}:'
        'gr=${f(m[3])}:gg=${f(m[4])}:gb=${f(m[5])}:'
        'br=${f(m[6])}:bg=${f(m[7])}:bb=${f(m[8])}';
    final o = offset.round();
    if (o == 0) return 'format=gbrp,$mixer';
    final e = 'clip(val${o > 0 ? '+' : ''}$o,0,255)';
    return "format=gbrp,$mixer,lutrgb=r='$e':g='$e':b='$e'";
  }
}
