import 'dart:math' as math;
import 'dart:typed_data';

/// يحوّل مضلّعاً إلى تغطية ناعمة الحواف (0..1) داخل نافذة من البكسلات.
///
/// [xy] إحداثيات متتالية x,y. القاعدة even-odd مثل مسار الرسم في المعاينة.
/// التغطية الأفقية دقيقة، والرأسية بأربع عينات لكل بكسل.
Float32List rasterizePolygon(
  Float64List xy, {
  required int left,
  required int top,
  required int width,
  required int height,
}) {
  const sub = 4;
  const weight = 1.0 / sub;
  final out = Float32List(width * height);
  final n = xy.length ~/ 2;
  if (n < 3) return out;

  final hits = <double>[];
  for (var row = 0; row < height; row++) {
    final base = row * width;
    for (var s = 0; s < sub; s++) {
      final y = top + row + (s + 0.5) / sub;
      hits.clear();
      for (var i = 0, j = n - 1; i < n; j = i++) {
        final y1 = xy[j * 2 + 1], y2 = xy[i * 2 + 1];
        if ((y1 <= y) != (y2 <= y)) {
          final x1 = xy[j * 2], x2 = xy[i * 2];
          hits.add(x1 + (y - y1) / (y2 - y1) * (x2 - x1) - left);
        }
      }
      hits.sort();
      for (var k = 0; k + 1 < hits.length; k += 2) {
        final a = math.max(0.0, hits[k]);
        final b = math.min(width.toDouble(), hits[k + 1]);
        if (b <= a) continue;
        final ia = a.floor(), ib = b.floor();
        if (ia == ib) {
          out[base + ia] += (b - a) * weight;
          continue;
        }
        out[base + ia] += (ia + 1 - a) * weight;
        for (var x = ia + 1; x < ib; x++) {
          out[base + x] += weight;
        }
        if (ib < width) out[base + ib] += (b - ib) * weight;
      }
    }
  }
  return out;
}
