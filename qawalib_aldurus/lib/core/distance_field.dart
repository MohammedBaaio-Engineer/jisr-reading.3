import 'dart:math' as math;
import 'dart:typed_data';

const _far = 1e12;

/// المسافة الإقليدية من كل بكسل إلى أقرب بكسل قيمته في [coverage] أقل من النصف.
///
/// خوارزمية Felzenszwalb & Huttenlocher، زمنها خطي في عدد البكسلات.
/// إن لم يوجد أي بكسل خارج الشكل تكون المسافات ضخمة (أي لا حافة).
Float32List distanceInside(Float32List coverage, int width, int height) {
  final size = math.max(width, height);
  final f = Float64List(size), d = Float64List(size), z = Float64List(size + 1);
  final v = Int32List(size);
  final grid = Float64List(width * height);
  for (var i = 0; i < grid.length; i++) {
    grid[i] = coverage[i] < 0.5 ? 0 : _far;
  }

  void transform(int n) {
    var k = 0;
    v[0] = 0;
    z[0] = double.negativeInfinity;
    z[1] = double.infinity;
    for (var q = 1; q < n; q++) {
      double s;
      while (true) {
        final p = v[k];
        s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
        if (s <= z[k]) {
          k--;
        } else {
          break;
        }
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = double.infinity;
    }
    k = 0;
    for (var q = 0; q < n; q++) {
      while (z[k + 1] < q) {
        k++;
      }
      final dx = q - v[k];
      d[q] = dx * dx + f[v[k]];
    }
  }

  for (var x = 0; x < width; x++) {
    for (var y = 0; y < height; y++) {
      f[y] = grid[y * width + x];
    }
    transform(height);
    for (var y = 0; y < height; y++) {
      grid[y * width + x] = d[y];
    }
  }
  final out = Float32List(width * height);
  for (var y = 0; y < height; y++) {
    final base = y * width;
    for (var x = 0; x < width; x++) {
      f[x] = grid[base + x];
    }
    transform(width);
    for (var x = 0; x < width; x++) {
      out[base + x] = math.sqrt(d[x]);
    }
  }
  return out;
}
