// يشغّل الأوامر التي يولّدها التطبيق على FFmpeg حقيقي ويفحص ألوان الناتج.
//
// يستخدم ffmpeg الموجود في PATH، أو المحدد في المتغير FFMPEG_BIN.
// إن وُجد المتغير RENDER_OUT تُحفظ الملفات الناتجة فيه لفحصها بالعين.
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:qawalib_aldurus/core/chroma.dart';
import 'package:qawalib_aldurus/core/color_grade.dart';
import 'package:qawalib_aldurus/core/ffmpeg_command.dart';
import 'package:qawalib_aldurus/core/magic_select.dart' show PixelImage;
import 'package:qawalib_aldurus/core/placement.dart';
import 'package:qawalib_aldurus/core/top_layer.dart';
import 'package:qawalib_aldurus/models/effects.dart';
import 'package:qawalib_aldurus/models/montage.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
import 'package:qawalib_aldurus/models/side_layout.dart';
import 'package:qawalib_aldurus/models/video_framing.dart';

import 'core_test.dart' show paint;

final ffmpeg = Platform.environment['FFMPEG_BIN'] ?? 'ffmpeg';

bool _available() {
  try {
    return Process.runSync(ffmpeg, ['-version']).exitCode == 0;
  } on ProcessException {
    return false;
  }
}

const w = 640, h = 480;
const gapN = Rect.fromLTRB(0.25, 0.25, 0.75, 0.75); // 160,120 .. 480,360

/// قالب ذهبي، فراغه داكن وفيه زخرفة خضراء 300..340 × 130..150.
final template = paint(w, h, (x, y) {
  if (x >= 300 && x < 340 && y >= 130 && y < 150) return (20, 180, 60);
  if (x >= 160 && x < 480 && y >= 120 && y < 360) return (24, 24, 24);
  return (212, 170, 70);
});

void main() {
  final skip = _available() ? null : 'ffmpeg غير مثبت';
  late Directory dir;

  setUpAll(() {
    if (skip != null) return;
    final out = Platform.environment['RENDER_OUT'];
    dir = out != null
        ? (Directory(out)..createSync(recursive: true))
        : Directory.systemTemp.createTempSync('render');
    // 1280×720: النصف الأيسر أزرق والأيمن أحمر، والربع الأسفل "ترجمة" بيضاء.
    final r = Process.runSync(ffmpeg, [
      '-y', '-f', 'lavfi', '-i', 'color=c=0x2040C0:s=1280x720:r=30:d=2', //
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
      '-vf',
      'format=gbrp,drawbox=x=640:y=0:w=640:h=720:color=0xC03020:t=fill,'
          'drawbox=x=0:y=540:w=1280:h=180:color=white:t=fill,'
          'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,'
          'setparams=colorspace=bt709:range=tv',
      '-c:v', 'libx264', '-crf', '10', '-colorspace', 'bt709',
      '-c:a', 'aac', '${dir.path}/in.mp4',
    ]);
    expect(r.exitCode, 0, reason: '${r.stderr}');
    // صوت بديل مدته 5 ثوانٍ ونغمته مختلفة.
    final a = Process.runSync(ffmpeg, [
      '-y', '-f', 'lavfi', '-i', 'sine=frequency=2000:duration=5', //
      '-c:a', 'aac', '${dir.path}/sound.m4a',
    ]);
    expect(a.exitCode, 0, reason: '${a.stderr}');
  });

  tearDownAll(() {
    if (skip == null && Platform.environment['RENDER_OUT'] == null) {
      dir.deleteSync(recursive: true);
    }
  });

  ComposeSpec spec(
    String name,
    Effects e, {
    VideoFraming framing = const VideoFraming(
      crop: Rect.fromLTRB(0, 0, 1, 0.75),
    ),
    ShapeSpec shape = const ShapeSpec(kind: ShapeKind.rect, box: gapN),
    PixelImage? image,
    String? video,
  }) {
    const size = Size(w * 1.0, h * 1.0);
    final b = shape.bounds;
    final gap = Rect.fromLTRB(b.left * w, b.top * h, b.right * w, b.bottom * h);
    final p = Placement.compute(const Size(1280, 720), gap, framing);
    final top = '${dir.path}/$name.rgba';
    File(top).writeAsBytesSync(
      buildTopLayer(
        TopLayerRequest(
          image: image ?? template,
          polygon: shape.toPolygon(size),
          chroma: shape.kind == ShapeKind.chroma ? ChromaKey.of(shape) : null,
          effects: e,
          videoRect: !e.blurFill && !p.covers(gap) ? evenOutward(p.dst) : null,
        ),
      ),
    );
    return ComposeSpec(
      videoPath: video ?? '${dir.path}/in.mp4',
      topLayerPath: top,
      canvasWidth: w,
      canvasHeight: h,
      videoSize: const Size(1280, 720),
      gap: gap,
      placement: p,
      effects: e,
      copyAudio: true,
    );
  }

  /// وصف الملف. بعض نسخ FFmpeg تقطع سجلّها عند الخروج، فنتأكد من اكتماله.
  String info(String file) {
    for (var i = 0; i < 10; i++) {
      final r = Process.runSync(ffmpeg, ['-hide_banner', '-i', file]);
      final log = '${r.stderr}${r.stdout}';
      if (log.contains('At least one output file')) return log;
    }
    fail('سجل FFmpeg غير مكتمل');
  }

  Uint8List frameAt(String file, double seconds) {
    final raw = '${dir.path}/frame.rgb';
    final d = Process.runSync(ffmpeg, [
      '-y', '-ss', '$seconds', '-i', file, '-frames:v', '1', //
      '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=rgb24',
      '-f', 'rawvideo', raw,
    ]);
    expect(d.exitCode, 0, reason: '${d.stderr}');
    final bytes = File(raw).readAsBytesSync();
    expect(bytes.length, w * h * 3, reason: 'لا إطار عند $seconds');
    return bytes;
  }

  String export(String name, ComposeSpec s, Montage m, {int sourceMs = 2000}) {
    final out = '${dir.path}/$name.mp4';
    for (final step in buildExportSteps(
      s,
      m,
      MontagePlan.of(m, sourceMs),
      hasAudio: true,
      clipPath: '${dir.path}/$name.clip.mov',
      output: out,
    )) {
      final r = Process.runSync(ffmpeg, step.args);
      expect(r.exitCode, 0, reason: '${step.args}\n${r.stderr}');
    }
    return out;
  }

  /// يصدّر، ثم يقرأ آخر إطار. إطار متأخر يثبت أن القالب لا يختفي بعد أول إطار.
  Uint8List render(String name, ComposeSpec s) =>
      frameAt(export(name, s, const Montage()), 1.5);

  void near(Uint8List f, int x, int y, List<int> rgb, {int tol = 6}) {
    final o = (y * w + x) * 3;
    for (var c = 0; c < 3; c++) {
      expect(
        f[o + c],
        closeTo(rgb[c], tol),
        reason: '($x,$y) = ${f.sublist(o, o + 3)} والمتوقع $rgb',
      );
    }
  }

  const gold = [212, 170, 70], blue = [32, 64, 192], red = [192, 48, 32];

  test('تركيب أساسي: ألوان القالب والفيديو صحيحة والترجمة مقصوصة', () {
    final f = render('basic', spec('basic', const Effects()));
    near(f, 20, 20, gold);
    near(f, 600, 460, gold);
    near(f, 200, 200, blue);
    near(f, 440, 200, red);
    near(f, 200, 355, blue); // لولا القص لكانت بيضاء
    near(f, 150, 240, gold);
    near(f, 490, 240, gold);
  }, skip: skip);

  test('المدة والصوت محفوظان', () {
    render('audio', spec('audio', const Effects()));
    final log = info('${dir.path}/audio.mp4');
    expect(log, contains('Audio: aac'));
    expect(log, contains('640x480'));
    expect(log, contains(RegExp(r'00:00:02\.\d')));
  }, skip: skip);

  test('تصغير الفيديو مع تعبئة مموّهة', () {
    final f = render(
      'fill',
      spec(
        'fill',
        const Effects(),
        framing: const VideoFraming(
          crop: Rect.fromLTRB(0, 0, 1, 0.75),
          zoom: 0.4,
        ),
      ),
    );
    near(f, 280, 240, blue);
    near(f, 170, 130, blue, tol: 12);
    near(f, 470, 350, red, tol: 12);
    near(f, 20, 20, gold);
  }, skip: skip);

  test('تصغير الفيديو دون تعبئة يُظهر القالب مكان النقص', () {
    final f = render(
      'nofill',
      spec(
        'nofill',
        const Effects(blurFill: false),
        framing: const VideoFraming(
          crop: Rect.fromLTRB(0, 0, 1, 0.75),
          zoom: 0.4,
        ),
      ),
    );
    near(f, 280, 240, blue);
    near(f, 170, 130, [24, 24, 24]);
    near(f, 470, 350, [24, 24, 24]);
  }, skip: skip);

  test('تكبير كبير مع إزاحة لا يترك حواف سوداء', () {
    final f = render(
      'zoom',
      spec(
        'zoom',
        const Effects(),
        framing: const VideoFraming(zoom: 6, offset: Offset(1.3, 0.4)),
      ),
    );
    for (final (x, y) in [(162, 122), (477, 122), (162, 357), (477, 357)]) {
      near(f, x, y, blue);
    }
  }, skip: skip);

  test('الزخارف تبقى فوق الفيديو', () {
    final f = render('orn', spec('orn', const Effects(keepOrnaments: true)));
    near(f, 320, 140, [20, 180, 60], tol: 10);
    near(f, 200, 200, blue);
  }, skip: skip);

  test('الألوان في التصدير تطابق مصفوفة المعاينة', () {
    const e = Effects(
      temperature: 0.6,
      saturation: -0.4,
      brightness: 0.2,
      sepia: 0.3,
    );
    final f = render('color', spec('color', e));
    near(f, 200, 200, _previewColor(e, blue));
    near(f, 440, 200, _previewColor(e, red));
    near(f, 20, 20, gold); // القالب لا يتلوّن
  }, skip: skip);

  test('كل المؤثرات معاً على مضلّع يخرج عن حدود الصورة', () {
    render(
      'all',
      spec(
        'all',
        const Effects(
          feather: 0.4,
          innerShadow: 0.6,
          fadeSide: FadeSide.left,
          sharpness: 0.8,
          sepia: 0.4,
          brightness: -0.1,
          keepOrnaments: true,
        ),
        framing: const VideoFraming(zoom: 0.7, offset: Offset(0.4, -0.3)),
        shape: const ShapeSpec(
          kind: ShapeKind.polygon,
          box: gapN,
          closed: true,
          points: [
            Offset(0, 0.1),
            Offset(0.61, 0),
            Offset(1, 0.503),
            Offset(0.377, 1),
          ],
        ),
      ),
    );
  }, skip: skip);

  test('لقطة JPG بنفس مقاس القالب وألوانه', () {
    final out = '${dir.path}/shot.jpg';
    final s = spec('shot', const Effects(feather: 0.2, innerShadow: 0.5));
    final r = Process.runSync(
      ffmpeg,
      buildSnapshotArgs(s, const Duration(milliseconds: 700), out),
    );
    expect(r.exitCode, 0, reason: '${r.stderr}');
    final raw = '${dir.path}/shot.rgb';
    Process.runSync(ffmpeg, [
      '-y',
      '-i',
      out,
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      raw,
    ]);
    final f = File(raw).readAsBytesSync();
    expect(f.length, w * h * 3);
    near(f, 20, 20, gold);
    near(f, 250, 240, blue);
  }, skip: skip);

  test('أقصى حركة للفيديو خارج الفراغ لا تُفشل الأمر', () {
    for (final (i, o) in const [Offset(3, 3), Offset(-0.55, 0.55)].indexed) {
      render(
        'edge$i',
        spec(
          'edge$i',
          const Effects(),
          framing: VideoFraming(zoom: 0.2, offset: o),
        ),
      );
    }
  }, skip: skip);

  // ---- الكرومة والزمن والصوت ----

  test('قالب بنافذة خضراء: الفيديو تحتها والكتابة فوقه', () {
    final img = paint(w, h, (x, y) {
      if (x >= 300 && x < 340 && y >= 200 && y < 240) return (255, 255, 255);
      if (x >= 160 && x < 480 && y >= 120 && y < 360) return (0, 220, 30);
      return (212, 170, 70);
    });
    final shape = autoDetectGap(img)!;
    final f = render(
      'chroma',
      spec('chroma', const Effects(), shape: shape, image: img),
    );
    near(f, 200, 200, blue);
    near(f, 440, 200, red);
    near(f, 320, 220, [255, 255, 255]);
    near(f, 100, 240, gold);
    // لا هالة خضراء حول النافذة.
    for (var x = 150; x < 172; x++) {
      final o = (240 * w + x) * 3;
      expect(f[o + 1] - f[o], lessThan(50), reason: 'x=$x');
    }
  }, skip: skip);

  double seconds(String file) {
    final m = RegExp(r'Duration: [^0-9]*(\d+):(\d+):([\d.]+)')
        .firstMatch(info(file))!;
    return int.parse(m[1]!) * 3600 +
        int.parse(m[2]!) * 60 +
        double.parse(m[3]!);
  }

  /// قوة نغمة ضمن [from] و [to] من الملف، من 0 إلى 1.
  double tone(String file, double hz, double from, double to) {
    final raw = '${dir.path}/tone.f32';
    final r = Process.runSync(ffmpeg, [
      '-y', '-ss', '$from', '-t', '${to - from}', '-i', file, //
      '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', raw,
    ]);
    if (r.exitCode != 0) return 0;
    final x = File(raw).readAsBytesSync().buffer.asFloat32List();
    var re = 0.0, im = 0.0;
    for (var i = 0; i < x.length; i++) {
      final a = 2 * math.pi * hz * i / 16000;
      re += x[i] * math.cos(a);
      im += x[i] * math.sin(a);
    }
    return x.isEmpty ? 0 : 2 * math.sqrt(re * re + im * im) / x.length;
  }

  // نغمة المصدر سعتها 1/8.
  const loud = 0.06, silent = 0.004;
  SoundTrack sound({List<Piece> pieces = const [], int delayMs = 0}) =>
      SoundTrack(
        path: '${dir.path}/sound.m4a',
        name: 'بديل',
        durationMs: 5000,
        pieces: pieces,
        delayMs: delayMs,
      );

  test('الفيديو على اليمين ويذوب حدّه الداخلي في القالب', () {
    const side = SideLayout(VideoSide.right, width: 0.5, softness: 0.4);
    final f = render(
      'side',
      spec(
        'side',
        side.applyTo(const Effects()),
        shape: side.shape,
        image: paint(w, h, (_, _) => (212, 170, 70)),
      ),
    );
    near(f, 100, 240, gold);
    near(f, 322, 240, gold); // بداية الذوبان
    near(f, 470, 5, blue); // بعد نهايته، وحتى أعلى الصورة
    near(f, 636, 475, red);
    final mid = f[(240 * w + 384) * 3];
    expect(mid, inInclusiveRange(80, 170)); // خليط بين الذهبي والأزرق
  }, skip: skip);

  test('كتم الصوت', () {
    final f = export(
      'mute',
      spec('mute', const Effects()),
      const Montage(muted: true),
    );
    expect(info(f), isNot(contains('Audio:')));
    expect(seconds(f), closeTo(2, 0.1));
  }, skip: skip);

  test('صوت بديل أطول: يتكرر الفيديو حتى نهايته والأصل مكتوم', () {
    final f = export(
      'loop',
      spec('loop', const Effects()),
      Montage(muted: true, sound: sound(), length: LengthMode.sound),
    );
    expect(seconds(f), closeTo(5, 0.1));
    expect(tone(f, 2000, 0.2, 1), greaterThan(loud));
    expect(tone(f, 2000, 4, 4.8), greaterThan(loud));
    expect(tone(f, 440, 0.2, 4.8), lessThan(silent));
    for (final t in [0.0, 1.95, 2.1, 4.8]) {
      final x = frameAt(f, t);
      near(x, 200, 200, blue);
      near(x, 20, 20, gold);
    }
  }, skip: skip);

  test('تكرار ثلاث مرات يكرر الصوت الأصلي أيضاً ويخلطه مع المضاف', () {
    final f = export(
      'repeat',
      spec('repeat', const Effects()),
      Montage(
        length: LengthMode.repeat,
        repeats: 3,
        sound: sound(pieces: const [Piece(2000, 5000)]),
      ),
    );
    expect(seconds(f), closeTo(6, 0.1));
    expect(tone(f, 440, 0.2, 1.8), greaterThan(loud));
    expect(tone(f, 440, 4.2, 5.8), greaterThan(loud));
    expect(tone(f, 2000, 1, 2.8), greaterThan(loud));
    expect(tone(f, 2000, 3.3, 5.8), lessThan(silent)); // انتهى المضاف
  }, skip: skip);

  // فيديو يتغير لونه ونغمته كل ثانية: أحمر 440، أخضر 880، أزرق 1320.
  String colored() {
    final f = '${dir.path}/colored.mp4';
    if (File(f).existsSync()) return f;
    final r = Process.runSync(ffmpeg, [
      for (final (c, hz) in [('red', 440), ('lime', 880), ('blue', 1320)]) ...[
        '-f', 'lavfi', '-i', 'color=c=$c:s=1280x720:r=25:d=1', //
        '-f', 'lavfi', '-i', 'sine=frequency=$hz:sample_rate=48000:d=1', //
      ],
      '-filter_complex',
      '[0:v][1:a][2:v][3:a][4:v][5:a]concat=n=3:v=1:a=1[v][a]',
      '-map', '[v]', '-map', '[a]', //
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', f, //
    ]);
    expect(r.exitCode, 0, reason: '${r.stderr}');
    return f;
  }

  test('حذف الوسط: تختفي الصورة والصوت معاً، ومع التكرار والسرعة', () {
    const pieces = [Piece(0, 1000), Piece(2000, 3000)];
    int main(Uint8List f) {
      final c = f.sublist((200 * w + 200) * 3, (200 * w + 200) * 3 + 3);
      return c.indexOf(c.reduce(math.max));
    }

    final once = export(
      'middle',
      spec('middle', const Effects(), video: colored()),
      const Montage(pieces: pieces),
      sourceMs: 3000,
    );
    expect(seconds(once), closeTo(2, 0.08));
    expect([0.1, 0.9, 1.1, 1.9].map((t) => main(frameAt(once, t))), [
      0, 0, 2, 2, //
    ]);
    expect(tone(once, 440, 0.1, 0.9), greaterThan(loud));
    expect(tone(once, 1320, 1.1, 1.9), greaterThan(loud));
    expect(tone(once, 880, 0, 2), lessThan(silent));

    final loop = export(
      'middle_loop',
      spec('middle_loop', const Effects(), video: colored()),
      const Montage(
        pieces: pieces,
        speed: 2,
        length: LengthMode.repeat,
        repeats: 3,
      ),
      sourceMs: 3000,
    );
    expect(seconds(loop), closeTo(3, 0.08));
    expect([0.2, 0.8, 1.2, 1.8, 2.8].map((t) => main(frameAt(loop, t))), [
      0, 2, 0, 2, 2, //
    ]);
    expect(tone(loop, 1320, 2.6, 2.9), greaterThan(loud));
  }, skip: skip);

  test('صوت مضاف مقصوص من وسطه ومتأخر عن البداية', () {
    final f = export(
      'sound_cut',
      spec('sound_cut', const Effects(), video: colored()),
      Montage(
        muted: true,
        sound: SoundTrack(
          path: colored(),
          name: 's',
          durationMs: 3000,
          pieces: const [Piece(200, 1000), Piece(2000, 2700)],
          delayMs: 500,
        ),
      ),
      sourceMs: 3000,
    );
    expect(seconds(f), closeTo(3, 0.08));
    expect(tone(f, 440, 0, 0.45), lessThan(silent));
    expect(tone(f, 440, 0.55, 1.25), greaterThan(loud));
    expect(tone(f, 1320, 1.35, 1.95), greaterThan(loud));
    expect(tone(f, 880, 0, 3), lessThan(silent));
    expect(tone(f, 1320, 2.1, 3), lessThan(silent));
  }, skip: skip);

  test('إبطاء وتثبيت آخر صورة وقص وتسريع', () {
    ComposeSpec s(String n) => spec(n, const Effects());
    const custom = Montage(length: LengthMode.custom, customMs: 5000);
    final slow = export(
      'slow',
      s('slow'),
      custom.copyWith(extend: ExtendMode.slow),
    );
    expect(seconds(slow), closeTo(5, 0.1));
    expect(tone(slow, 440, 4, 4.8), greaterThan(loud)); // الطبقة لم تتغير
    near(frameAt(slow, 4.7), 200, 200, blue);

    final hold = export(
      'hold',
      s('hold'),
      custom.copyWith(extend: ExtendMode.freeze),
    );
    expect(seconds(hold), closeTo(5, 0.1));
    expect(tone(hold, 440, 0.2, 1.8), greaterThan(loud));
    expect(tone(hold, 440, 2.5, 4.8), lessThan(silent));
    near(frameAt(hold, 4.8), 200, 200, blue);

    final cut = export(
      'cut',
      s('cut'),
      const Montage(pieces: [Piece(500, 1700)], speed: 2, volume: 0.5),
    );
    expect(seconds(cut), closeTo(0.6, 0.1));
    near(frameAt(cut, 0.4), 200, 200, blue);
  }, skip: skip);
}

List<int> _previewColor(Effects e, List<int> c) {
  final m = ColorGrade.from(e).toFlutterMatrix();
  return [
    for (var r = 0; r < 3; r++)
      (m[r * 5] * c[0] +
              m[r * 5 + 1] * c[1] +
              m[r * 5 + 2] * c[2] +
              m[r * 5 + 4])
          .round()
          .clamp(0, 255),
  ];
}
