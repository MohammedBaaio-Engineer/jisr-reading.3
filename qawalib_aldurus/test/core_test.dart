import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:qawalib_aldurus/core/color_grade.dart';
import 'package:qawalib_aldurus/core/distance_field.dart';
import 'package:qawalib_aldurus/core/magic_select.dart';
import 'package:qawalib_aldurus/core/placement.dart';
import 'package:qawalib_aldurus/core/polygon_raster.dart';
import 'package:qawalib_aldurus/core/top_layer.dart';
import 'package:qawalib_aldurus/models/effects.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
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
}
