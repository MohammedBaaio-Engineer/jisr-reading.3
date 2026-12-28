// يشغّل الأوامر التي يولّدها التطبيق على FFmpeg حقيقي ويفحص ألوان الناتج.
//
// يستخدم ffmpeg الموجود في PATH، أو المحدد في المتغير FFMPEG_BIN.
// إن وُجد المتغير RENDER_OUT تُحفظ الملفات الناتجة فيه لفحصها بالعين.
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:qawalib_aldurus/core/color_grade.dart';
import 'package:qawalib_aldurus/core/ffmpeg_command.dart';
import 'package:qawalib_aldurus/core/placement.dart';
import 'package:qawalib_aldurus/core/top_layer.dart';
import 'package:qawalib_aldurus/models/effects.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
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
  }) {
    const size = Size(w * 1.0, h * 1.0);
    final b = shape.bounds;
    final gap = Rect.fromLTRB(b.left * w, b.top * h, b.right * w, b.bottom * h);
    final p = Placement.compute(const Size(1280, 720), gap, framing);
    final top = '${dir.path}/$name.rgba';
    File(top).writeAsBytesSync(
      buildTopLayer(
        TopLayerRequest(
          image: template,
          polygon: shape.toPolygon(size),
          effects: e,
          videoRect: !e.blurFill && !p.covers(gap) ? evenOutward(p.dst) : null,
        ),
      ),
    );
    return ComposeSpec(
      videoPath: '${dir.path}/in.mp4',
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

  /// يصدّر، ثم يقرأ آخر إطار. إطار متأخر يثبت أن القالب لا يختفي بعد أول إطار.
  Uint8List render(String name, ComposeSpec s) {
    final out = '${dir.path}/$name.mp4';
    final r = Process.runSync(ffmpeg, buildExportArgs(s, out));
    expect(r.exitCode, 0, reason: '${r.stderr}');
    final raw = '${dir.path}/$name.rgb';
    final d = Process.runSync(ffmpeg, [
      '-y', '-ss', '1.5', '-i', out, '-frames:v', '1', //
      '-vf', 'scale=in_color_matrix=bt709:in_range=tv,format=rgb24',
      '-f', 'rawvideo', raw,
    ]);
    expect(d.exitCode, 0, reason: '${d.stderr}');
    final bytes = File(raw).readAsBytesSync();
    expect(bytes.length, w * h * 3);
    return bytes;
  }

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
    final r = Process.runSync(ffmpeg, ['-i', '${dir.path}/audio.mp4']);
    final log = '${r.stderr}${r.stdout}';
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
