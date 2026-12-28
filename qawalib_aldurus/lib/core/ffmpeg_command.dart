import 'dart:math' as math;
import 'dart:ui';

import '../models/effects.dart';
import 'color_grade.dart';
import 'placement.dart';

/// كل ما يلزم لبناء أمر FFmpeg.
class ComposeSpec {
  const ComposeSpec({
    required this.videoPath,
    required this.topLayerPath,
    required this.canvasWidth,
    required this.canvasHeight,
    required this.videoSize,
    required this.gap,
    required this.placement,
    required this.effects,
    this.assumeBt709 = false,
    this.copyAudio = false,
  });

  final String videoPath;

  /// ملف خام RGBA بمقاس القالب، من [buildTopLayer].
  final String topLayerPath;
  final int canvasWidth;
  final int canvasHeight;

  /// مقاس الفيديو كما يُعرض، بعد تطبيق التدوير المسجّل في الملف.
  final Size videoSize;

  /// حدود الفراغ بالبكسل.
  final Rect gap;
  final Placement placement;
  final Effects effects;

  /// فيديو عالي الدقة لا يصرّح بمصفوفة ألوانه.
  final bool assumeBt709;

  /// الصوت الأصلي AAC أصلاً، فيُنسخ دون إعادة ترميز.
  final bool copyAudio;
}

List<String> buildExportArgs(ComposeSpec s, String output) => [
  '-y',
  '-i',
  s.videoPath,
  ..._topInput(s),
  '-filter_complex',
  '${buildFilterGraph(s)}[out]',
  '-map',
  '[out]',
  '-map',
  '0:a:0?',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '20',
  '-pix_fmt',
  'yuv420p',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-color_range',
  'tv',
  if (s.copyAudio) ...['-c:a', 'copy'] else ...['-c:a', 'aac', '-b:a', '192k'],
  '-map_metadata',
  '-1',
  '-movflags',
  '+faststart',
  output,
];

List<String> buildSnapshotArgs(ComposeSpec s, Duration at, String output) => [
  '-y',
  '-ss',
  (at.inMilliseconds / 1000).toStringAsFixed(3),
  '-i',
  s.videoPath,
  ..._topInput(s),
  '-filter_complex',
  '${buildFilterGraph(s)},scale=in_color_matrix=bt709:in_range=tv:'
      'out_color_matrix=bt601:out_range=pc,format=yuvj420p[out]',
  '-map',
  '[out]',
  '-frames:v',
  '1',
  '-update',
  '1',
  '-q:v',
  '2',
  output,
];

List<String> _topInput(ComposeSpec s) => [
  '-f',
  'rawvideo',
  '-pix_fmt',
  'rgba',
  '-s',
  '${s.canvasWidth}x${s.canvasHeight}',
  '-i',
  s.topLayerPath,
];

/// يبني سلسلة المرشّحات دون اسم المخرج الأخير.
String buildFilterGraph(ComposeSpec s) {
  const toYuv709 = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';
  final canvas = Rect.fromLTWH(
    0,
    0,
    s.canvasWidth.toDouble(),
    s.canvasHeight.toDouble(),
  );
  final roi = evenOutward(s.gap).intersect(canvas);
  final dst = evenOutward(s.placement.dst);
  final crop = s.placement.crop;
  // لا يكون فارغاً: Placement يُبقي جزءاً من الفيديو داخل الفراغ دائماً.
  final v = dst.intersect(roi);
  final covers = s.placement.covers(s.gap);
  final fill = s.effects.blurFill && !covers;

  final source = [
    if (s.assumeBt709) 'setparams=colorspace=bt709',
    // لا أثر له إلا إن كانت بكسلات الفيديو غير مربعة.
    'scale=${s.videoSize.width.round()}:${s.videoSize.height.round()}',
    'setsar=1',
  ].join(',');

  final grade = ColorGrade.from(s.effects);
  final finish = [if (!grade.isIdentity) grade.toFfmpeg(), toYuv709].join(',');

  final chains = <String>[];
  final fg = _foreground(crop, dst, v, s.effects.sharpness);

  if (fill) {
    final sigma = blurSigma(s.effects.blurStrength, s.gap);
    final fr = evenOutward(s.placement.fillRect(s.gap, sigma));
    // التمويه على نسخة مصغّرة: أسرع بكثير والنتيجة نفسها.
    final down = math.max(1.0, math.min(roi.width, roi.height) / 90);
    final sw = math.max(8, (fr.width / down / 2).round() * 2);
    final sh = math.max(8, (fr.height / down / 2).round() * 2);
    final small = math.max(0.3, sigma * sw / fr.width);
    chains
      ..add('[0:v:0]$source,split=2[a][b]')
      ..add(
        '[b]crop=${_wh(crop)}:${_xy(crop)},scale=$sw:$sh:flags=area,'
        'gblur=sigma=${small.toStringAsFixed(3)}:steps=2,'
        'scale=${_wh(fr)}:flags=bicubic,'
        'crop=${_wh(roi)}:${_xy(roi.shift(-fr.topLeft))},'
        'setsar=1,format=yuv420p[bg]',
      )
      ..add('[a]$fg,setsar=1,format=yuv420p[fg]')
      ..add(
        '[bg][fg]overlay=${(v.left - roi.left).round()}:'
        '${(v.top - roi.top).round()}:format=yuv420,'
        '$finish,pad=${s.canvasWidth}:${s.canvasHeight}:${_xy(roi)}[base]',
      );
  } else {
    chains.add(
      '[0:v:0]$source,$fg,setsar=1,$finish,'
      'pad=${s.canvasWidth}:${s.canvasHeight}:${_xy(v)}[base]',
    );
  }
  chains
    ..add(
      '[1:v]scale=out_color_matrix=bt709:out_range=tv,'
      'format=yuva420p[top]',
    )
    ..add(
      '[base][top]overlay=0:0:format=yuv420:eof_action=repeat,'
      'setparams=range=tv:color_primaries=bt709:color_trc=bt709:'
      'colorspace=bt709',
    );
  return chains.join(';');
}

/// انحراف التمويه بالبكسل على مقاس القالب.
double blurSigma(double strength, Rect gap) =>
    (0.01 + 0.07 * strength) * math.min(gap.width, gap.height);

/// مقدار مرشّح unsharp عند أقصى الشريط.
const maxSharpen = 1.8;

/// يقص من المصدر الجزء الظاهر فقط ثم يكبّره، فلا نعالج بكسلات لن تُرى.
String _foreground(Rect crop, Rect dst, Rect v, double sharpness) {
  final kx = dst.width / crop.width, ky = dst.height / crop.height;
  final src = evenOutward(
    Rect.fromLTRB(
      crop.left + (v.left - dst.left) / kx,
      crop.top + (v.top - dst.top) / ky,
      crop.left + (v.right - dst.left) / kx,
      crop.top + (v.bottom - dst.top) / ky,
    ),
  ).intersect(crop);
  final vw = v.width.round(), vh = v.height.round();
  final ox = math.max(
    0,
    (v.left - dst.left - (src.left - crop.left) * kx).round(),
  );
  final oy = math.max(0, (v.top - dst.top - (src.top - crop.top) * ky).round());
  final sw = math.max((src.width * kx).round(), ox + vw);
  final sh = math.max((src.height * ky).round(), oy + vh);
  return [
    'crop=${_wh(src)}:${_xy(src)}',
    'scale=$sw:$sh:flags=bicubic',
    'crop=$vw:$vh:$ox:$oy',
    if (sharpness > 0)
      'unsharp=5:5:${(sharpness * maxSharpen).toStringAsFixed(3)}:5:5:0',
  ].join(',');
}

String _wh(Rect r) => '${r.width.round()}:${r.height.round()}';
String _xy(Rect r) => '${r.left.round()}:${r.top.round()}';
