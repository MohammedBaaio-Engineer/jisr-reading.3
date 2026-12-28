import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

/// صورة خام بترتيب RGBA غير مضروبة في الشفافية.
class PixelImage {
  const PixelImage(this.rgba, this.width, this.height);
  final Uint8List rgba;
  final int width;
  final int height;
}

class MagicRequest {
  const MagicRequest(this.image, this.seed, this.sensitivity);
  final PixelImage image;

  /// نقطة اللمس، نسبية 0..1.
  final Offset seed;
  final double sensitivity;
}

/// اللمسة التلقائية: تعبئة من نقطة اللمس، ثم تتبّع الحدّ الخارجي وتبسيطه إلى مضلّع
/// نقاطه نسبية وقابلة للسحب. ترجع قائمة فارغة إن كانت المنطقة أصغر من أن تُستخدم.
List<Offset> magicSelect(MagicRequest r) {
  final w = r.image.width, h = r.image.height;
  final sx = (r.seed.dx * w).floor().clamp(0, w - 1);
  final sy = (r.seed.dy * h).floor().clamp(0, h - 1);
  final tolerance = 2 + (r.sensitivity.clamp(0.0, 1.0) * 120).round();
  var mask = floodFill(r.image, sx, sy, tolerance);
  var count = 0;
  for (final m in mask) {
    count += m;
  }
  if (count < 64) return const [];
  // توسعة بسيطة لتغطية بكسلات التنعيم عند حافة الفراغ.
  mask = dilate(dilate(mask, w, h), w, h);
  final contour = traceOuterContour(mask, w, h);
  // نزيد التبسيط حتى يصبح عدد النقاط مناسباً للسحب بالإصبع.
  var eps = 1.0;
  var poly = simplifyClosed(contour, eps);
  while (poly.length > 60 && eps < 12) {
    eps *= 1.3;
    poly = simplifyClosed(contour, eps);
  }
  if (poly.length < 3) return const [];
  return [for (final p in poly) Offset(p.dx / w, p.dy / h)];
}

/// تعبئة رباعية الجوار: كل بكسل متصل لا يبعد لونه عن لون البداية أكثر من [tolerance].
Uint8List floodFill(PixelImage img, int sx, int sy, int tolerance) {
  final w = img.width, h = img.height, px = img.rgba;
  final mask = Uint8List(w * h);
  final s = (sy * w + sx) * 4;
  final r0 = px[s], g0 = px[s + 1], b0 = px[s + 2], a0 = px[s + 3];

  bool match(int i) {
    final o = i * 4;
    final a = px[o + 3];
    // البكسلات الشفافة متشابهة مهما كان لونها المخزّن.
    if (a0 < 16 && a < 16) return true;
    return (a - a0).abs() <= tolerance &&
        (px[o] - r0).abs() <= tolerance &&
        (px[o + 1] - g0).abs() <= tolerance &&
        (px[o + 2] - b0).abs() <= tolerance;
  }

  final stack = <int>[sy * w + sx];
  while (stack.isNotEmpty) {
    final i = stack.removeLast();
    if (mask[i] != 0 || !match(i)) continue;
    final y = i ~/ w, start = y * w, end = start + w - 1;
    var l = i, r = i;
    while (l > start && mask[l - 1] == 0 && match(l - 1)) {
      l--;
    }
    while (r < end && mask[r + 1] == 0 && match(r + 1)) {
      r++;
    }
    mask.fillRange(l, r + 1, 1);
    for (final dy in const [-1, 1]) {
      final ny = y + dy;
      if (ny < 0 || ny >= h) continue;
      final shift = dy * w;
      var open = false;
      for (var k = l + shift; k <= r + shift; k++) {
        final ok = mask[k] == 0 && match(k);
        if (ok && !open) stack.add(k);
        open = ok;
      }
    }
  }
  return mask;
}

/// توسعة القناع بكسلاً واحداً.
Uint8List dilate(Uint8List m, int w, int h) {
  final out = Uint8List.fromList(m);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final i = y * w + x;
      if (m[i] != 0) continue;
      if ((x > 0 && m[i - 1] != 0) ||
          (x < w - 1 && m[i + 1] != 0) ||
          (y > 0 && m[i - w] != 0) ||
          (y < h - 1 && m[i + w] != 0)) {
        out[i] = 1;
      }
    }
  }
  return out;
}

/// يتتبّع الحدّ الخارجي على زوايا البكسلات (تُتجاهل الثقوب الداخلية).
List<Offset> traceOuterContour(Uint8List m, int w, int h) {
  final first = m.indexOf(1);
  if (first < 0) return const [];
  bool inside(int x, int y) =>
      x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] != 0;

  // الاتجاهات: شرق، جنوب، غرب، شمال. المنطقة دائماً على يمين اتجاه السير.
  const dx = [1, 0, -1, 0], dy = [0, 1, 0, -1];
  // إزاحة البكسل الأمامي الأيمن والأيسر عن الزاوية الحالية لكل اتجاه.
  const rx = [0, -1, -1, 0], ry = [0, 0, -1, -1];
  const lx = [0, 0, -1, -1], ly = [-1, 0, 0, -1];

  final x0 = first % w, y0 = first ~/ w;
  var x = x0, y = y0, dir = 0;
  final pts = <Offset>[];
  do {
    pts.add(Offset(x.toDouble(), y.toDouble()));
    x += dx[dir];
    y += dy[dir];
    if (!inside(x + rx[dir], y + ry[dir])) {
      dir = (dir + 1) % 4;
    } else if (inside(x + lx[dir], y + ly[dir])) {
      dir = (dir + 3) % 4;
    }
  } while (x != x0 || y != y0 || dir != 0);
  return pts;
}

/// تبسيط Douglas–Peucker لمسار مغلق.
List<Offset> simplifyClosed(List<Offset> p, double eps) {
  if (p.length < 4) return p;
  // نبدأ من نقطتين متباعدتين حتى لا يعتمد الناتج على نقطة البداية وحدها.
  int farthest(int from) {
    var best = from, bestD = -1.0;
    for (var i = 0; i < p.length; i++) {
      final d = (p[i] - p[from]).distanceSquared;
      if (d > bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  final a = farthest(0), b = farthest(a);
  final lo = math.min(a, b), hi = math.max(a, b);
  final one = p.sublist(lo, hi + 1);
  final two = [...p.sublist(hi), ...p.sublist(0, lo + 1)];
  final s1 = _simplifyOpen(one, eps), s2 = _simplifyOpen(two, eps);
  return [...s1.take(s1.length - 1), ...s2.take(s2.length - 1)];
}

List<Offset> _simplifyOpen(List<Offset> p, double eps) {
  final keep = Uint8List(p.length);
  keep[0] = 1;
  keep[p.length - 1] = 1;
  final stack = <(int, int)>[(0, p.length - 1)];
  while (stack.isNotEmpty) {
    final (s, e) = stack.removeLast();
    var idx = -1, best = eps;
    for (var i = s + 1; i < e; i++) {
      final d = distanceToSegment(p[i], p[s], p[e]);
      if (d > best) {
        best = d;
        idx = i;
      }
    }
    if (idx > 0) {
      keep[idx] = 1;
      stack
        ..add((s, idx))
        ..add((idx, e));
    }
  }
  return [
    for (var i = 0; i < p.length; i++)
      if (keep[i] == 1) p[i],
  ];
}

double distanceToSegment(Offset p, Offset a, Offset b) {
  final ab = b - a;
  final len = ab.distanceSquared;
  if (len == 0) return (p - a).distance;
  final t = (((p.dx - a.dx) * ab.dx + (p.dy - a.dy) * ab.dy) / len).clamp(
    0.0,
    1.0,
  );
  return (p - (a + ab * t)).distance;
}
