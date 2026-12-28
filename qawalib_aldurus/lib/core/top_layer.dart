import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import '../models/effects.dart';
import 'chroma.dart';
import 'distance_field.dart';
import 'magic_select.dart';
import 'polygon_raster.dart';

class TopLayerRequest {
  const TopLayerRequest({
    required this.image,
    required this.polygon,
    required this.effects,
    this.chroma,
    this.videoRect,
    this.premultiply = false,
  });

  final PixelImage image;

  /// رؤوس الفراغ بإحداثيات [image].
  final List<Offset> polygon;
  final Effects effects;

  /// إن وُجد فالفراغ هو ما يطابق اللون داخل [polygon]، لا المضلّع نفسه.
  final ChromaKey? chroma;

  /// مستطيل الفيديو بإحداثيات [image] إن كان لا يغطي الفراغ والتعبئة المموّهة معطّلة؛
  /// خارج هذا المستطيل تظهر صورة القالب نفسها.
  final Rect? videoRect;

  /// ‏true للرسم في Flutter، و false لتمريرها إلى FFmpeg.
  final bool premultiply;
}

/// يبني "الطبقة العليا": صورة القالب وفيها الفراغ مفتوح، مع نعومة الحافة والتلاشي
/// والظل الداخلي والزخارف مدموجة فيها.
///
/// المعاينة والتصدير يستخدمان هذه الدالة نفسها، ولذلك يتطابقان.
Uint8List buildTopLayer(TopLayerRequest r) {
  final w = r.image.width, h = r.image.height, src = r.image.rgba;
  final fx = r.effects;
  final chroma = r.chroma;
  final matte = chroma == null
      ? null
      : chromaMatte(
          r.image,
          chroma,
          fillInside:
              fx.feather > 0 ||
              fx.fadeSide != FadeSide.none ||
              r.videoRect != null,
        );
  final out = matte?.rgb ?? Uint8List(w * h * 4);
  // الأجزاء الشفافة خارج الفراغ تصير بيضاء لأن MP4 لا يدعم الشفافية.
  for (var o = 0; matte == null && o < out.length; o += 4) {
    final a = src[o + 3];
    out[o] = _onWhite(src[o], a);
    out[o + 1] = _onWhite(src[o + 1], a);
    out[o + 2] = _onWhite(src[o + 2], a);
    out[o + 3] = 255;
  }
  if (r.polygon.length < 3 || (chroma != null && matte == null)) return out;

  var minX = double.infinity, minY = double.infinity;
  var maxX = double.negativeInfinity, maxY = double.negativeInfinity;
  final xy = Float64List(r.polygon.length * 2);
  for (var i = 0; i < r.polygon.length; i++) {
    final p = r.polygon[i];
    xy[i * 2] = p.dx;
    xy[i * 2 + 1] = p.dy;
    minX = math.min(minX, p.dx);
    maxX = math.max(maxX, p.dx);
    minY = math.min(minY, p.dy);
    maxY = math.max(maxY, p.dy);
  }
  final x0 = (minX.floor() - 1).clamp(0, w), x1 = (maxX.ceil() + 1).clamp(0, w);
  final y0 = (minY.floor() - 1).clamp(0, h), y1 = (maxY.ceil() + 1).clamp(0, h);
  final rw = x1 - x0, rh = y1 - y0;
  if (rw <= 0 || rh <= 0) return out;

  final cover = rasterizePolygon(xy, left: x0, top: y0, width: rw, height: rh);
  if (matte != null) {
    // المضلّع هنا هو حدود المنطقة فقط، والشكل الحقيقي من القناع.
    for (var y = 0; y < rh; y++) {
      for (var x = 0; x < rw; x++) {
        cover[y * rw + x] = cover[y * rw + x] < 0.01
            ? 0
            : matte.cover[(y0 + y) * w + x0 + x];
      }
    }
  }
  final minSide = math.min(maxX - minX, maxY - minY);
  final featherPx = fx.feather * 0.3 * minSide;
  final shadowPx = fx.innerShadow <= 0
      ? 0.0
      : (0.04 + 0.16 * fx.innerShadow) * minSide;
  final dist = featherPx > 0 || shadowPx > 0
      ? distanceInside(cover, rw, rh)
      : null;

  final base = fx.keepOrnaments && matte == null
      ? _dominantColor(out, w, cover, x0, y0, rw, rh)
      : null;
  // حساسية أعلى = فرق لوني أصغر يكفي لاعتبار البكسل زخرفة.
  final threshold = 150 - 140 * fx.ornamentSensitivity.clamp(0.0, 1.0);

  final fadeSpan = switch (fx.fadeSide) {
    FadeSide.none => 0.0,
    FadeSide.top || FadeSide.bottom => (maxY - minY) * fx.fadeAmount,
    FadeSide.left || FadeSide.right => (maxX - minX) * fx.fadeAmount,
  };

  for (var y = 0; y < rh; y++) {
    for (var x = 0; x < rw; x++) {
      final i = y * rw + x;
      var m = cover[i] > 1 ? 1.0 : cover[i].toDouble();
      if (m <= 0) continue;
      final px = x0 + x + 0.5, py = y0 + y + 0.5;

      if (featherPx > 0) m *= _smooth((dist![i] - 0.5) / featherPx);
      if (fadeSpan > 0) {
        final d = switch (fx.fadeSide) {
          FadeSide.top => py - minY,
          FadeSide.bottom => maxY - py,
          FadeSide.left => px - minX,
          FadeSide.right => maxX - px,
          FadeSide.none => fadeSpan,
        };
        m *= _smooth(d / fadeSpan);
      }

      final o = ((y0 + y) * w + x0 + x) * 4;
      if (base != null) {
        final diff = _maxDiff(out, o, base);
        // البكسل الشفاف في صورة PNG هو الفراغ نفسه وليس زخرفة.
        final orn = src[o + 3] < 16
            ? 0.0
            : _smooth((diff - threshold * 0.7) / (threshold * 0.6));
        m *= 1 - orn;
      }

      final alpha = 1 - m;
      final shade = shadowPx > 0
          ? 0.85 * fx.innerShadow * (1 - _smooth((dist![i] - 0.5) / shadowPx))
          : 0.0;
      // الظل فوق الفيديو وتحت القالب.
      var outA = alpha + shade * (1 - alpha);
      final v = r.videoRect;
      final uncovered =
          v != null &&
          (px < v.left || px > v.right || py < v.top || py > v.bottom);
      for (var c = 0; c < 3; c++) {
        final t = out[o + c];
        var pre = t * alpha;
        if (uncovered) pre += (1 - outA) * t;
        if (r.premultiply) {
          out[o + c] = pre.round();
        } else if (uncovered) {
          out[o + c] = pre.round();
        } else if (outA > 0.002) {
          out[o + c] = (pre / outA).round().clamp(0, 255);
        }
      }
      if (uncovered) outA = 1;
      out[o + 3] = (outA * 255).round();
      if (r.premultiply) {
        // ضمان صحة الضرب المسبق بعد التقريب.
        for (var c = 0; c < 3; c++) {
          if (out[o + c] > out[o + 3]) out[o + c] = out[o + 3];
        }
      }
    }
  }
  return out;
}

int _onWhite(int c, int a) =>
    a == 255 ? c : (c * a + 255 * (255 - a) + 127) ~/ 255;

double _smooth(double t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

int _maxDiff(Uint8List px, int o, (int, int, int) c) => math.max(
  (px[o] - c.$1).abs(),
  math.max((px[o + 1] - c.$2).abs(), (px[o + 2] - c.$3).abs()),
);

/// اللون الغالب داخل الفراغ، ويُعتبر لون خلفيته.
(int, int, int) _dominantColor(
  Uint8List px,
  int w,
  Float32List cover,
  int x0,
  int y0,
  int rw,
  int rh,
) {
  final bins = Int32List(4096);
  for (var y = 0; y < rh; y++) {
    for (var x = 0; x < rw; x++) {
      if (cover[y * rw + x] < 0.99) continue;
      final o = ((y0 + y) * w + x0 + x) * 4;
      bins[(px[o] >> 4) << 8 | (px[o + 1] >> 4) << 4 | px[o + 2] >> 4]++;
    }
  }
  var top = 0;
  for (var i = 1; i < bins.length; i++) {
    if (bins[i] > bins[top]) top = i;
  }
  final center = (
    ((top >> 8) << 4) + 8,
    (((top >> 4) & 15) << 4) + 8,
    ((top & 15) << 4) + 8,
  );
  var r = 0, g = 0, b = 0, n = 0;
  for (var y = 0; y < rh; y++) {
    for (var x = 0; x < rw; x++) {
      if (cover[y * rw + x] < 0.99) continue;
      final o = ((y0 + y) * w + x0 + x) * 4;
      if (_maxDiff(px, o, center) > 20) continue;
      r += px[o];
      g += px[o + 1];
      b += px[o + 2];
      n++;
    }
  }
  return n == 0 ? center : (r ~/ n, g ~/ n, b ~/ n);
}
