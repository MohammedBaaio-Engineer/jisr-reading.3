import 'dart:math' as math;
import 'dart:ui';

import '../models/effects.dart';
import '../models/montage.dart';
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

/// أمر FFmpeg واحد. [weight] نصيبه من شريط التقدم.
class ExportStep {
  const ExportStep(this.args, this.durationMs, this.weight);
  final List<String> args;
  final int durationMs;
  final double weight;

  Map<String, dynamic> toJson() => {
    'args': args,
    'durationMs': durationMs,
    'weight': weight,
  };
}

/// خطوات التصدير. التكرار يحتاج خطوتين: يُعالَج المقطع مرة واحدة إلى [clipPath]،
/// ثم يُكرَّر الناتج دون إعادة ترميز؛ فساعة من التكرار لا تكلّف أكثر من مقطعها.
List<ExportStep> buildExportSteps(
  ComposeSpec s,
  Montage m,
  MontagePlan p, {
  required bool hasAudio,
  required String clipPath,
  required String output,
}) {
  final original = hasAudio && m.originalVolume > 0;
  final sound = m.sound != null && m.sound!.volume > 0 ? m.sound : null;
  final untouched =
      !p.isTrimmed &&
      p.speed == 1 &&
      p.totalMs == p.playedMs &&
      sound == null &&
      (!original || m.volume == 1);
  final from = p.runs.first.start;
  final video = [
    '-y',
    if (from > 0) ...['-ss', _sec(from)],
    if (p.isTrimmed) ...['-t', _sec(p.runs.last.end - from)],
    '-i',
    s.videoPath,
    ..._topInput(s),
  ];

  if (untouched) {
    return [
      ExportStep(
        [
          ...video,
          '-filter_complex',
          '${buildFilterGraph(s)}[out]',
          '-map',
          '[out]',
          if (original) ...[
            '-map',
            '0:a:0',
            if (s.copyAudio) ...['-c:a', 'copy'] else ..._aac,
          ],
          ..._x264,
          ..._mp4,
          output,
        ],
        p.totalMs,
        1,
      ),
    ];
  }

  final speed = p.speed;
  final time = [
    ..._videoCuts(p.runs),
    if (speed != 1) 'setpts=PTS/${speed.toStringAsFixed(6)}',
    // التسريع يضاعف عدد الإطارات في الثانية؛ 30 تكفي.
    if (speed > 1) 'fps=30',
  ].join(',');
  final originalChain = [
    ..._audioCuts(p.runs, 'o'),
    ..._tempo(speed),
    'volume=${m.originalVolume.toStringAsFixed(3)}',
  ].join(',');
  final soundRuns = sound == null ? const <Piece>[] : joinPieces(sound.parts);
  final soundInput = sound == null
      ? const <String>[]
      : ['-ss', _sec(soundRuns.first.start), '-i', sound.path];

  /// يخلط صوت الفيديو مع الصوت المضاف، ويكمل الباقي بالصمت.
  String mix(String original, String? sound) => [
    if (sound != null && original.isNotEmpty) ...[
      '$original[o]',
      '$sound[s]',
      '[o][s]amix=inputs=2:duration=longest:normalize=0,'
          'alimiter=limit=0.97:level=false,apad[a]',
    ] else
      '${sound ?? original},apad[a]',
  ].join(';');
  String soundChain(int input) => [
    '[$input:a:0]atrim=end=${_sec(soundRuns.last.end - soundRuns.first.start)}',
    ..._audioCuts(soundRuns, 's'),
    if (sound!.delayMs > 0) 'adelay=${sound.delayMs}:all=1',
    'volume=${sound.volume.toStringAsFixed(3)}',
  ].join(',');

  if (!p.loops) {
    final freeze = p.freezeMs > 0
        ? ',tpad=stop_mode=clone:stop_duration=${_sec(p.freezeMs + 1000)}'
        : '';
    final audio = original || sound != null
        ? mix(
            original ? '[0:a:0]$originalChain' : '',
            sound == null ? null : soundChain(2),
          )
        : '';
    return [
      ExportStep(
        [
          ...video,
          ...soundInput,
          '-filter_complex',
          '${buildFilterGraph(s, time: time)}$freeze[out]'
              '${audio.isEmpty ? '' : ';$audio'}',
          '-map',
          '[out]',
          if (audio.isNotEmpty) ...['-map', '[a]', ..._aac],
          ..._x264,
          '-t',
          _sec(p.totalMs),
          ..._mp4,
          output,
        ],
        p.totalMs,
        1,
      ),
    ];
  }

  final clipCost = p.playedMs / (p.playedMs + p.totalMs * 0.03);
  final audio = original || sound != null
      ? mix(
          original ? '[0:a:0]aresample=async=1' : '',
          sound == null ? null : soundChain(1),
        )
      : '';
  return [
    ExportStep(
      [
        ...video,
        '-filter_complex',
        '${buildFilterGraph(s, time: time)}[out]'
            // الصوت بطول المقطع تماماً حتى لا ينزاح مع كل تكرار.
            '${original ? ';[0:a:0]$originalChain,apad[a]' : ''}',
        '-map',
        '[out]',
        if (original) ...['-map', '[a]', '-c:a', 'pcm_s16le', '-ac', '2'],
        ..._x264,
        '-t',
        _sec(p.playedMs),
        clipPath,
      ],
      p.playedMs,
      clipCost,
    ),
    ExportStep(
      [
        '-y',
        '-stream_loop',
        '-1',
        '-i',
        clipPath,
        ...soundInput,
        if (audio.isNotEmpty) ...['-filter_complex', audio],
        '-map',
        '0:v:0',
        '-c:v',
        'copy',
        if (audio.isNotEmpty) ...['-map', '[a]', ..._aac],
        '-t',
        _sec(p.totalMs),
        ..._mp4,
        output,
      ],
      p.totalMs,
      1 - clipCost,
    ),
  ];
}

/// يحذف ما بين الأجزاء ويقرّب ما بعدها. الأزمنة من بداية الجزء الأول.
List<String> _videoCuts(List<Piece> runs) {
  if (runs.length < 2) return const [];
  final zero = runs.first.start;
  return [
    "select='${[for (final r in runs) 'gte(t,${_sec(r.start - zero)})*lt(t,${_sec(r.end - zero)})'].join('+')}'",
    "setpts='PTS-(${[for (var i = 1; i < runs.length; i++) '${_sec(runs[i].start - runs[i - 1].end)}*gte(T,${_sec(runs[i].start - zero)})'].join('+')})/TB'",
  ];
}

/// مثل [_videoCuts] للصوت، بدقة العينة، مع تلاشٍ قصير جداً يمنع الطقطقة عند
/// موضع القص. [id] يميّز أسماء المسارات.
List<String> _audioCuts(List<Piece> runs, String id) {
  if (runs.length < 2) return const [];
  final zero = runs.first.start, n = runs.length;
  String names(String k) => [for (var i = 0; i < n; i++) '[$id$k$i]'].join();
  return [
    'aresample=async=1:first_pts=0',
    [
      'asplit=$n${names('a')}',
      for (var i = 0; i < n; i++)
        '[${id}a$i]atrim=${_sec(runs[i].start - zero)}:'
            '${_sec(runs[i].end - zero)},asetpts=PTS-STARTPTS,'
            'afade=t=in:d=0.01,'
            'afade=t=out:st=${_sec(runs[i].length - 10)}:d=0.01[${id}b$i]',
      '${names('b')}concat=n=$n:v=0:a=1',
    ].join(';'),
  ];
}

const _aac = ['-c:a', 'aac', '-b:a', '192k'];
const _mp4 = ['-map_metadata', '-1', '-movflags', '+faststart'];
const _x264 = [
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
];

String _sec(int ms) => (ms / 1000).toStringAsFixed(3);

/// تغيير السرعة دون تغيير طبقة الصوت. المرشّح لا يقبل أقل من النصف دفعة واحدة.
List<String> _tempo(double speed) {
  final out = <String>[];
  var s = speed;
  while (s < 0.5) {
    out.add('atempo=0.5');
    s /= 0.5;
  }
  if ((s - 1).abs() > 1e-6) out.add('atempo=${s.toStringAsFixed(6)}');
  return out;
}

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

/// يبني سلسلة المرشّحات دون اسم المخرج الأخير. [time] مرشّحات تسبق التركيب.
String buildFilterGraph(ComposeSpec s, {String time = ''}) {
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
    if (time.isNotEmpty) time,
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
