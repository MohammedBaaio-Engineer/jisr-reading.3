import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:qawalib_aldurus/core/chroma.dart';
import 'package:qawalib_aldurus/core/color_grade.dart';
import 'package:qawalib_aldurus/core/distance_field.dart';
import 'package:qawalib_aldurus/core/magic_select.dart';
import 'package:qawalib_aldurus/core/placement.dart';
import 'package:qawalib_aldurus/core/polygon_raster.dart';
import 'package:qawalib_aldurus/core/top_layer.dart';
import 'package:qawalib_aldurus/models/effects.dart';
import 'package:qawalib_aldurus/models/montage.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
import 'package:qawalib_aldurus/models/side_layout.dart';
import 'package:qawalib_aldurus/models/video_framing.dart';
import 'package:qawalib_aldurus/widgets/rect_drag.dart';

typedef Rgb = (int, int, int);

PixelImage paint(int w, int h, Rgb Function(int x, int y) color) {
  final px = Uint8List(w * h * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final (r, g, b) = color(x, y);
      px.setAll((y * w + x) * 4, [r, g, b, 255]);
    }
  }
  return PixelImage(px, w, h);
}

double area(List<Offset> p) {
  var a = 0.0;
  for (var i = 0; i < p.length; i++) {
    final q = p[(i + 1) % p.length];
    a += p[i].dx * q.dy - q.dx * p[i].dy;
  }
  return a.abs() / 2;
}

void main() {
  test('تغطية المضلّع تساوي مساحته حتى مع حدود كسرية', () {
    final c = rasterizePolygon(
      Float64List.fromList([2.5, 2.25, 10.75, 2.25, 10.75, 8, 2.5, 8]),
      left: 0,
      top: 0,
      width: 14,
      height: 12,
    );
    expect(c.fold(0.0, (a, b) => a + b), closeTo(8.25 * 5.75, 0.01));
  });

  test('مسافة الحافة تطابق الحساب المباشر', () {
    const w = 23, h = 17;
    final rnd = math.Random(4);
    final cover = Float32List.fromList(
      List.generate(w * h, (_) => rnd.nextDouble() < 0.08 ? 0.0 : 1.0),
    );
    final d = distanceInside(cover, w, h);
    for (var i = 0; i < w * h; i++) {
      var best = double.infinity;
      for (var j = 0; j < w * h; j++) {
        if (cover[j] >= 0.5) continue;
        final dx = i % w - j % w, dy = i ~/ w - j ~/ w;
        best = math.min(best, math.sqrt(dx * dx + dy * dy));
      }
      expect(d[i], closeTo(best, 1e-3));
    }
  });

  test('اللمسة التلقائية تجد دائرة وتتجاهل زخرفة داخلها', () {
    final img = paint(300, 200, (x, y) {
      final d = math.sqrt(math.pow(x - 150, 2) + math.pow(y - 100, 2));
      if ((x - 150).abs() < 10 && (y - 60).abs() < 10) return (200, 0, 0);
      return d < 70 ? (20, 20, 20) : (240, 230, 200);
    });
    final p = magicSelect(MagicRequest(img, const Offset(0.5, 0.6), 0.3));
    final px = [for (final o in p) Offset(o.dx * 300, o.dy * 200)];
    expect(p.length, inInclusiveRange(8, 60));
    // التوسعة بكسلان على كل جهة.
    expect(area(px), closeTo(math.pi * 72 * 72, math.pi * 72 * 72 * 0.03));
  });

  test('اللمسة على منطقة ضئيلة لا ترجع شكلاً', () {
    final img = paint(50, 50, (x, y) => (x * 5, y * 5, (x * y) % 255));
    expect(magicSelect(MagicRequest(img, const Offset(0.5, 0.5), 0)), isEmpty);
  });

  test('حفظ الشكل والمؤثرات والموضع في JSON واسترجاعها', () {
    const s = ShapeSpec(
      kind: ShapeKind.magic,
      box: Rect.fromLTRB(0, 0, 1, 1),
      points: [Offset(0.1, 0.2), Offset(0.9, 0.2), Offset(0.5, 0.8)],
      closed: true,
      seed: Offset(0.5, 0.4),
      sensitivity: 0.7,
    );
    final s2 = ShapeSpec.fromJson(s.toJson());
    expect(s2.toJson(), s.toJson());
    expect(s2.isValid, isTrue);
    const e = Effects(
      feather: 0.4,
      fadeSide: FadeSide.left,
      keepOrnaments: true,
    );
    expect(Effects.fromJson(e.toJson()).toJson(), e.toJson());
    const f = VideoFraming(
      crop: Rect.fromLTRB(0, 0, 1, 0.8),
      zoom: 2,
      offset: Offset(0.1, -0.2),
    );
    expect(VideoFraming.fromJson(f.toJson()).toJson(), f.toJson());
  });

  group('الطبقة العليا', () {
    // خلفية ذهبية، وفراغ أسود 20..80 فيه زخرفة حمراء.
    final img = paint(100, 100, (x, y) {
      if (x >= 40 && x < 50 && y >= 40 && y < 50) return (220, 30, 30);
      return x >= 20 && x < 80 && y >= 20 && y < 80
          ? (0, 0, 0)
          : (200, 160, 60);
    });
    const gap = [
      Offset(20, 20),
      Offset(80, 20),
      Offset(80, 80),
      Offset(20, 80),
    ];
    int alpha(Uint8List p, int x, int y) => p[(y * 100 + x) * 4 + 3];

    test('الفراغ مفتوح وما حوله معتم', () {
      final p = buildTopLayer(
        TopLayerRequest(image: img, polygon: gap, effects: const Effects()),
      );
      expect(alpha(p, 50, 60), 0);
      expect(alpha(p, 45, 45), 0);
      expect(alpha(p, 10, 10), 255);
      expect(p.sublist(0, 3), [200, 160, 60]);
    });

    test('إبقاء الزخارف', () {
      final p = buildTopLayer(
        TopLayerRequest(
          image: img,
          polygon: gap,
          effects: const Effects(keepOrnaments: true),
        ),
      );
      expect(alpha(p, 45, 45), 255);
      expect(p[(45 * 100 + 45) * 4], 220);
      expect(alpha(p, 60, 60), 0);
    });

    test('النعومة تتدرج نحو الداخل', () {
      final p = buildTopLayer(
        TopLayerRequest(
          image: img,
          polygon: gap,
          effects: const Effects(feather: 1),
        ),
      );
      final row = [for (var x = 20; x < 50; x++) alpha(p, x, 60)];
      expect(row.first, greaterThan(240));
      for (var i = 1; i < row.length; i++) {
        expect(row[i], lessThanOrEqualTo(row[i - 1]));
      }
      expect(row.last, 0);
    });

    test('التلاشي من الجهة المختارة فقط', () {
      final p = buildTopLayer(
        TopLayerRequest(
          image: img,
          polygon: gap,
          effects: const Effects(fadeSide: FadeSide.bottom, fadeAmount: 0.5),
        ),
      );
      expect(alpha(p, 60, 79), greaterThan(240));
      expect(alpha(p, 60, 22), 0);
      expect(alpha(p, 21, 30), 0);
    });

    test('الظل أسود عند الحافة ويختفي في الوسط', () {
      final p = buildTopLayer(
        TopLayerRequest(
          image: img,
          polygon: gap,
          effects: const Effects(innerShadow: 1),
        ),
      );
      expect(alpha(p, 20, 60), greaterThan(190));
      expect(p[(60 * 100 + 20) * 4], 0);
      expect(alpha(p, 50, 60), 0);
    });
  });

  test('الفيديو يغطي الفراغ عند التكبير 1، ولا يغطيه عند التصغير', () {
    const gap = Rect.fromLTWH(100, 50, 400, 400);
    const video = Size(1920, 1080);
    final p = Placement.compute(video, gap, const VideoFraming());
    expect(p.covers(gap), isTrue);
    expect(p.dst.height, closeTo(400, 1e-6));
    expect(p.dst.center, gap.center);
    expect(
      Placement.compute(video, gap, const VideoFraming(zoom: 0.5)).covers(gap),
      isFalse,
    );
  });

  test('القص أرقامه زوجية وداخل الفيديو حتى مع أبعاد فردية', () {
    final c = Placement.evenCrop(
      const Size(1281, 721),
      const Rect.fromLTRB(0.1, 0, 1, 0.777),
    );
    for (final v in [c.left, c.top, c.right, c.bottom]) {
      expect(v % 2, 0);
    }
    expect(c.right, lessThanOrEqualTo(1281));
    expect(c.bottom, lessThanOrEqualTo(721));
  });

  test('كل تركيبات الألوان ضمن حدود FFmpeg، والقيم الصفرية محايدة', () {
    expect(ColorGrade.from(const Effects()).isIdentity, isTrue);
    for (final t in [-1.0, 1.0]) {
      for (final s in [-1.0, 1.0]) {
        for (final p in [0.0, 1.0]) {
          final g = ColorGrade.from(
            Effects(temperature: t, saturation: s, sepia: p),
          );
          expect(g.m.every((v) => v.abs() < 2), isTrue);
        }
      }
    }
  });

  test('سحب المقابض لا يقلب المستطيل ولا يخرج عن الصورة', () {
    const r = Rect.fromLTRB(0.2, 0.2, 0.8, 0.8);
    final a = dragHandle(r, const RectHandle(-1, 0), const Offset(5, 0));
    expect(a.width, greaterThan(0));
    expect(
      dragHandle(r, const RectHandle(1, 1), const Offset(5, 5)).bottomRight,
      const Offset(1, 1),
    );
    expect(moveInside(r, const Offset(-1, 1)).topLeft.dx, closeTo(0, 1e-9));
  });

  group('الكرومة', () {
    const green = (0, 200, 40), gold = (212, 170, 70);
    // نافذة خضراء 50..150 × 40..110 حافتها اليسرى منعّمة، وفيها حرف أبيض
    // مجوّف، ونقطة خضراء شاردة خارجها.
    final img = paint(200, 150, (x, y) {
      if (x >= 5 && x < 8 && y >= 5 && y < 8) return green;
      if (x == 50 && y >= 40 && y < 110) return (106, 185, 55);
      if (x > 50 && x < 150 && y >= 40 && y < 110) {
        final ring = math.max((x - 100).abs(), (y - 75).abs());
        return ring >= 4 && ring <= 10 ? (255, 255, 255) : green;
      }
      return gold;
    });

    ShapeSpec detect(PixelImage i) => autoDetectGap(i)!;

    test('تُكتشف وحدها، والحرف فوق الفيديو، والنقطة الشاردة مهملة', () {
      final s = detect(img);
      expect(s.kind, ShapeKind.chroma);
      expect(s.box.left * 200, closeTo(50, 4));
      expect(s.box.right * 200, closeTo(150, 4));
      expect(s.isValid, isTrue);
      final m = chromaMatte(img, ChromaKey.of(s))!;
      double at(int x, int y) => m.cover[y * 200 + x];
      expect(at(60, 60), 1);
      expect(at(100, 75), 1); // داخل الحرف المجوّف
      expect(at(93, 75), 0); // الحرف نفسه
      expect(at(6, 6), 0);
      expect(at(20, 75), 0);
      // الحافة نصف شفافة، ولونها ذهبي صافٍ بلا أثر أخضر.
      expect(at(50, 75), closeTo(0.5, 0.05));
      final o = (75 * 200 + 50) * 4;
      expect(m.rgb.sublist(o, o + 3), [212, 170, 70]);
    });

    // إطار ذهبي على خلفية بنفس لون ما بداخله.
    PixelImage framed(bool Function(double x, double y) line, {int s = 1}) =>
        paint(300 * s, 200 * s, (x, y) {
          return line(x / s - 150, y / s - 100) ? gold : (245, 245, 240);
        });
    final frames = <String, bool Function(double, double)>{
      'دائرة': (x, y) => (math.sqrt(x * x + y * y) - 70).abs() < 3,
      'مربع': (x, y) => (math.max(x.abs(), y.abs()) - 60).abs() < 3,
      'معيّن': (x, y) => (x.abs() + y.abs() - 85).abs() < 4,
      'نجمة': (x, y) {
        final a = math.atan2(y, x), r = math.sqrt(x * x + y * y);
        return (r - 60 - 18 * math.cos(8 * a)).abs() < 5;
      },
    };
    const touch = ShapeSpec(
      kind: ShapeKind.chroma,
      box: Rect.zero,
      key: 0xF5F5F0,
      seed: Offset(0.5, 0.5),
      everywhere: false,
    );

    for (final f in frames.entries) {
      test('${f.key}: يزول اللون داخل الإطار وتبقى الخلفية', () {
        for (final broken in [false, true]) {
          for (final scale in [1, 3]) {
            // انقطاع بعرض 3 بكسل في أعلى الإطار.
            final img = framed(
              (x, y) => f.value(x, y) && !(broken && y < 0 && x.abs() < 1.5),
              s: scale,
            );
            final m = chromaMatte(img, ChromaKey.of(touch))!;
            double at(int x, int y) =>
                m.cover[y * scale * img.width + x * scale];
            expect(at(150, 100), 1);
            expect(at(150, 130), 1);
            for (final (x, y) in [(5, 5), (290, 100), (150, 5), (20, 190)]) {
              expect(at(x, y), 0, reason: 'انقطاع=$broken مقياس=$scale');
            }
          }
        }
        // والتحديد التلقائي يختار ما داخل الإطار.
        final auto = detect(framed(f.value));
        expect(auto.box.left, greaterThan(0.1));
        expect(auto.box.right, lessThan(0.9));
      });
    }

    test('خلفية خضراء أو شفافة مع إطار: التلقائي يختار ما داخله', () {
      final g = paint(300, 200, (x, y) {
        final d = math.max((x - 150).abs(), (y - 100).abs());
        return d > 57 && d < 63 ? gold : green;
      });
      expect(detect(g).box.width * 300, closeTo(118, 8));
      final clear = paint(300, 200, (x, y) => gold);
      for (var i = 0; i < 300 * 200; i++) {
        final d = math.max((i % 300 - 150).abs(), (i ~/ 300 - 100).abs());
        if (d <= 57 || d >= 63) clear.rgba.setAll(i * 4, [0, 0, 0, 0]);
      }
      final s = detect(clear);
      expect(s.key, isNull);
      expect(s.box.width * 300, closeTo(118, 8));
    });

    test('حرف مجوّف داخل الإطار: عينه تصير شفافة مثل ما حوله', () {
      final img = framed((x, y) {
        final d = math.max(x.abs(), y.abs());
        return (d - 60).abs() < 3 || (d - 10).abs() < 3;
      });
      final m = chromaMatte(
        img,
        ChromaKey.of(touch.copyWith(seed: const Offset(0.5, 0.65))),
      )!;
      expect(m.cover[100 * 300 + 150], 1);
      expect(m.cover[100 * 300 + 160], 0);
      expect(m.cover[5 * 300 + 5], 0);
    });

    test('منطقة متصلة واحدة مقابل كل المناطق', () {
      final two = paint(200, 100, (x, y) {
        final inY = y >= 20 && y < 80;
        return inY && (x >= 20 && x < 80 || x >= 120 && x < 180)
            ? (10, 10, 10)
            : gold;
      });
      const s = ShapeSpec(
        kind: ShapeKind.chroma,
        box: Rect.zero,
        key: 0x0A0A0A,
        seed: Offset(0.25, 0.5),
      );
      expect(resolveChroma(two, s)!.box.right, greaterThan(0.89));
      expect(
        resolveChroma(two, s.copyWith(everywhere: false))!.box.right,
        lessThan(0.45),
      );
    });

    test('شفافية PNG تُستخدم كما هي، ونصف الشفاف يبقى نصف شفاف', () {
      final png = paint(100, 100, (x, y) => gold);
      for (var y = 20; y < 80; y++) {
        for (var x = 20; x < 80; x++) {
          png.rgba.setAll((y * 100 + x) * 4, [0, 0, 0, x < 30 ? 128 : 0]);
        }
      }
      final s = detect(png);
      expect(s.key, isNull);
      final top = buildTopLayer(
        TopLayerRequest(
          image: png,
          polygon: s.toPolygon(const Size(100, 100)),
          chroma: ChromaKey.of(s),
          effects: const Effects(),
        ),
      );
      List<int> at(int x, int y) =>
          top.sublist((y * 100 + x) * 4, (y * 100 + x) * 4 + 4);
      expect(at(50, 50)[3], 0);
      expect(at(25, 50), [0, 0, 0, 128]);
      expect(at(5, 5), [212, 170, 70, 255]);
    });

    test('فراغ داكن محاط بالقالب يُكتشف، والصورة الموحّدة لا', () {
      final dark = paint(300, 200, (x, y) {
        final d = math.sqrt(math.pow(x - 150, 2) + math.pow(y - 100, 2));
        return d < 70 ? (20, 20, 20) : gold;
      });
      final s = detect(dark);
      expect(s.everywhere, isFalse);
      expect(s.box.width * 300, closeTo(140, 6));
      expect(autoDetectGap(paint(100, 100, (_, _) => gold)), isNull);
      // قالب أخضر بفراغ أسود: الخلفية ليست الكرومة.
      final onGreen = paint(
        300,
        200,
        (x, y) => x > 100 && x < 200 && y > 50 && y < 150 ? (0, 0, 0) : green,
      );
      expect(detect(onGreen).key, 0);
    });

    test('النعومة والتلاشي لا يُظهران الأخضر', () {
      final s = detect(img);
      final top = buildTopLayer(
        TopLayerRequest(
          image: img,
          polygon: s.toPolygon(const Size(200, 150)),
          chroma: ChromaKey.of(s),
          effects: const Effects(feather: 0.5, fadeSide: FadeSide.top),
        ),
      );
      for (var y = 42; y < 108; y++) {
        final o = (y * 200 + 60) * 4;
        if (top[o + 3] < 20) continue;
        expect(top[o + 1] - top[o], lessThan(10), reason: 'y=$y');
      }
    });

    test('استبدال الصورة يعيد البحث، والشكل الهندسي لا يتغير', () {
      final s = detect(img);
      final moved = paint(
        200,
        150,
        (x, y) => x >= 90 && x < 190 && y >= 20 && y < 140 ? green : gold,
      );
      expect(refitShape((moved, s)).box.left * 200, closeTo(90, 4));
      const e = ShapeSpec.initial();
      expect(refitShape((moved, e)), same(e));
      expect(ShapeSpec.fromJson(s.toJson()).toJson(), s.toJson());
      final old = s.toJson()..remove('everywhere');
      expect(ShapeSpec.fromJson(old).everywhere, isTrue);
    });
  });

  group('خطة الزمن', () {
    const sound = SoundTrack(
      path: 'a',
      name: 'a',
      durationMs: 65000,
      pieces: [Piece(5000, 65000)],
    );

    test('المقطع كما هو، والقص، والسرعة', () {
      final p = MontagePlan.of(const Montage(), 10000);
      expect((p.totalMs, p.loops, p.isTrimmed), (10000, false, false));
      final q = MontagePlan.of(
        const Montage(pieces: [Piece(2000, 8000)], speed: 2),
        10000,
      );
      expect((q.totalMs, q.sourceAt(0), q.sourceAt(1000)), (3000, 2000, 4000));
    });

    test('إطالة إلى طول الصوت: تكرار وإبطاء وتثبيت', () {
      const m = Montage(sound: sound, length: LengthMode.sound);
      final loop = MontagePlan.of(m, 25000);
      expect((loop.totalMs, loop.loops), (60000, true));
      expect(loop.sourceAt(26000), 1000);
      expect(loop.loopAt(51000), 2);
      final slow = MontagePlan.of(m.copyWith(extend: ExtendMode.slow), 25000);
      expect(slow.loops, isFalse);
      expect(slow.sourceAt(30000), 12500);
      final hold = MontagePlan.of(m.copyWith(extend: ExtendMode.freeze), 25000);
      expect((hold.freezeMs, hold.sourceAt(40000)), (35000, 25000));
      // صوت أقصر من الفيديو: يُقطع الفيديو عنده.
      expect(MontagePlan.of(m, 90000).totalMs, 60000);
      expect(MontagePlan.of(m, 90000).loops, isFalse);
    });

    test('تقسيم وحذف من الوسط: قفزة واحدة، والقسم وحده لا يقفز', () {
      final two = splitPieces(const [Piece(0, 10000)], 4000)!;
      expect(two, const [Piece(0, 4000), Piece(4000, 10000)]);
      expect(joinPieces(two), const [Piece(0, 10000)]);
      final three = splitPieces(two, 6000)!;
      expect(splitPieces(three, 6100), isNull); // قريب جداً من الطرف
      final p = MontagePlan.of(
        Montage(
          pieces: [three[0], three[2]],
          speed: 2,
          length: LengthMode.repeat,
        ),
        10000,
      );
      expect((p.playedMs, p.totalMs, p.isTrimmed), (4000, 8000, true));
      expect([0, 1999, 2000, 3999, 4000, 6500].map(p.sourceAt), [
        0, 3998, 6000, 9998, 0, 7000, //
      ]);
      expect([0, 1999, 2000, 4000, 6500].map(p.segmentAt), [0, 0, 1, 2, 3]);
    });

    test('أجزاء متداخلة أو خارج الملف تُصحّح، وتأخير الصوت يزيد المدة', () {
      expect(
        validPieces(const [
          Piece(-5, 500),
          Piece(300, 900),
          Piece(950, 999),
        ], 1000),
        const [Piece(0, 500), Piece(500, 900)],
      );
      final s = sound.copyWith(
        pieces: const [Piece(0, 1000), Piece(3000, 5000)],
        delayMs: 2000,
      );
      expect((s.playableMs, s.endMs), (3000, 5000));
      expect(
        MontagePlan.of(
          Montage(sound: s, length: LengthMode.sound),
          900,
        ).totalMs,
        5000,
      );
    });

    test('عدد مرات ومدة محددة وقيم شاذة', () {
      final r = MontagePlan.of(
        const Montage(length: LengthMode.repeat, repeats: 4),
        3000,
      );
      expect((r.totalMs, r.loops), (12000, true));
      final c = MontagePlan.of(
        const Montage(length: LengthMode.custom, customMs: 7000),
        3000,
      );
      expect(c.repeats, closeTo(7 / 3, 1e-9));
      final odd = MontagePlan.of(
        const Montage(pieces: [Piece(99999, 5)], length: LengthMode.sound),
        200,
      );
      expect((odd.pieces.first.start, odd.clipMs, odd.totalMs), (0, 200, 200));
    });
  });

  test('التخطيط الجانبي يُقرأ من القالب كما كُتب فيه', () {
    for (final side in VideoSide.values) {
      for (final soft in [0.0, 0.5]) {
        final a = SideLayout(side, width: 0.3, softness: soft);
        final b = SideLayout.of(
          ShapeSpec.fromJson(a.shape.toJson()),
          Effects.fromJson(a.applyTo(const Effects()).toJson()),
        )!;
        expect((b.side, b.softness), (side, soft));
        expect(b.width, closeTo(0.3, 1e-9));
      }
    }
    expect(SideLayout.of(const ShapeSpec.initial(), const Effects()), isNull);
  });
}
