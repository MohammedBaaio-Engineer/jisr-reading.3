import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui';

import '../models/shape_spec.dart';
import 'distance_field.dart';
import 'magic_select.dart';

/// ما الذي يصير شفافاً في صورة القالب.
class ChromaKey {
  const ChromaKey({this.color, this.sensitivity = 0.35, this.seed});

  factory ChromaKey.of(ShapeSpec s) => ChromaKey(
    color: s.key,
    sensitivity: s.sensitivity,
    seed: s.everywhere ? null : s.seed,
  );

  /// اللون المطلوب إزالته 0xRRGGBB، أو null لاستخدام شفافية الصورة نفسها (PNG).
  final int? color;
  final double sensitivity;

  /// إن وُجدت يُزال اللون داخل الإطار المغلق المحيط بهذه النقطة فقط، وإلا فمن
  /// كل المناطق المشابهة.
  final Offset? seed;

  int get tolerance => 2 + (sensitivity.clamp(0.0, 1.0) * 120).round();
}

/// قناع الشفافية: [cover] هو 1 حيث يظهر الفيديو كاملاً و0 حيث تظهر الصورة.
class ChromaMatte {
  const ChromaMatte(this.cover, this.rgb, this.box);
  final Float32List cover;

  /// ألوان القالب بعد إزالة أثر لون الكرومة من الحواف (RGBA معتم).
  final Uint8List rgb;

  /// حدود المنطقة بالبكسل.
  final Rect box;
}

/// يبني القناع، أو يرجع null إن لم توجد منطقة تستحق.
///
/// [fillInside] يمدّ ألوان الإطار إلى داخل المنطقة، حتى لا يظهر لون الكرومة مع
/// نعومة الحافة أو التلاشي.
ChromaMatte? chromaMatte(
  PixelImage img,
  ChromaKey k, {
  bool fillInside = false,
}) {
  final w = img.width, h = img.height, n = w * h, src = img.rgba;
  final rgb = Uint8List(n * 4);
  for (var o = 0; o < rgb.length; o += 4) {
    final a = src[o + 3];
    for (var c = 0; c < 3; c++) {
      final v = src[o + c];
      rgb[o + c] = a == 255 ? v : (v * a + 255 * (255 - a) + 127) ~/ 255;
    }
    rgb[o + 3] = 255;
  }

  final key = k.color;
  final kr = (key ?? 0) >> 16 & 255, kg = (key ?? 0) >> 8 & 255;
  final kb = (key ?? 0) & 255;
  int diff(int i) {
    final o = i * 4;
    return math.max(
      (rgb[o] - kr).abs(),
      math.max((rgb[o + 1] - kg).abs(), (rgb[o + 2] - kb).abs()),
    );
  }

  final tolerance = k.tolerance;
  bool match(int i) =>
      key == null ? src[i * 4 + 3] < 250 : diff(i) <= tolerance;

  // ---- المناطق المتصلة ----
  final label = Int32List(n), stack = Int32List(n);
  final size = <int>[0], boxes = <(int, int, int, int)>[(0, 0, 0, 0)];
  for (var s = 0; s < n; s++) {
    if (label[s] != 0 || !match(s)) continue;
    final id = size.length;
    var top = 0, count = 0;
    var l = w, t = h, r = 0, b = 0;
    stack[top++] = s;
    label[s] = id;
    while (top > 0) {
      final i = stack[--top];
      final x = i % w, y = i ~/ w;
      // حجم المنطقة في صور PNG يُقاس بما هو شفاف فعلاً، لا بالظلال الخفيفة.
      if (key != null || src[i * 4 + 3] < 16) count++;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > b) b = y;
      void visit(int j) {
        if (label[j] == 0 && match(j)) {
          label[j] = id;
          stack[top++] = j;
        }
      }

      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (y > 0) visit(i - w);
      if (y < h - 1) visit(i + w);
    }
    size.add(count);
    boxes.add((l, t, r + 1, b + 1));
  }

  final least = math.max(64, n ~/ 2000);
  final seed = k.seed;
  final Uint8List kept;
  var l = w, t = h, r = 0, b = 0;
  if (seed != null) {
    final id = _labelNear(label, w, h, seed, 4);
    if (id == 0 || size[id] < least) return null;
    final (x0, y0, x1, y1) = boxes[id];
    kept = Uint8List(n);
    for (var i = 0; i < n; i++) {
      if (label[i] == id) kept[i] = 1;
    }
    // وصلت إلى حافة الصورة: ربما تسرّبت من انقطاع في خط الإطار.
    if (x0 == 0 || y0 == 0 || x1 == w || y1 == h) {
      final closed = _insideBrokenFrame(kept, w, h, seed, least);
      if (closed != null) kept.setAll(0, closed);
    }
    _addEnclosed(kept, label, w, h);
    for (var i = 0; i < n; i++) {
      if (kept[i] == 0) continue;
      final x = i % w, y = i ~/ w;
      l = math.min(l, x);
      t = math.min(t, y);
      r = math.max(r, x + 1);
      b = math.max(b, y + 1);
    }
  } else {
    final keep = Uint8List(size.length);
    final biggest = size.reduce(math.max);
    if (biggest < least) return null;
    for (var id = 1; id < size.length; id++) {
      if (size[id] < least || size[id] * 20 < biggest) continue;
      keep[id] = 1;
      final (x0, y0, x1, y1) = boxes[id];
      l = math.min(l, x0);
      t = math.min(t, y0);
      r = math.max(r, x1);
      b = math.max(b, y1);
    }
    // فراغات صغيرة داخل حدود المنطقة، مثل عيون الحروف: تصير شفافة أيضاً.
    for (var id = 1; id < size.length; id++) {
      final (x0, y0, x1, y1) = boxes[id];
      if (x0 >= l && y0 >= t && x1 <= r && y1 <= b) keep[id] = 1;
    }
    kept = Uint8List(n);
    for (var i = 0; i < n; i++) {
      kept[i] = keep[label[i]];
    }
  }

  // ---- القناع والحواف ----
  final cover = Float32List(n);
  for (var i = 0; i < n; i++) {
    if (kept[i] == 0) continue;
    if (key != null) {
      cover[i] = 1;
    } else {
      final o = i * 4, a = src[o + 3];
      cover[i] = 1 - a / 255;
      // اللون الأصلي لا الممزوج بالأبيض، فالشفافية ستُطبَّق عليه فوق الفيديو.
      if (a > 0) {
        for (var c = 0; c < 3; c++) {
          rgb[o + c] = src[o + c];
        }
      }
    }
  }
  final radius = math.max(w, h) > 1200 ? 3 : 2;
  if (key != null) {
    _softenEdges(rgb, cover, w, h, (kr, kg, kb), diff, radius, tolerance);
  }
  if (fillInside) _fillInside(rgb, cover, w, h);
  return ChromaMatte(
    cover,
    rgb,
    Rect.fromLTRB(
      math.max(0, l - radius).toDouble(),
      math.max(0, t - radius).toDouble(),
      math.min(w, r + radius).toDouble(),
      math.min(h, b + radius).toDouble(),
    ),
  );
}

/// يفصل ما داخل الإطار عن خارجه حين يكون في خطه انقطاع صغير: يضيّق المنطقة حتى
/// ينغلق الانقطاع، ثم يعيدها إلى حدودها. يرجع null إن لم يوجد إطار يحيط بالنقطة.
Uint8List? _insideBrokenFrame(
  Uint8List region,
  int w,
  int h,
  Offset seed,
  int least,
) {
  final n = w * h;
  final dist = distanceInside(
    Float32List.fromList([for (final v in region) v.toDouble()]),
    w,
    h,
  );
  final queue = Int32List(n);
  for (final part in const [0.003, 0.006, 0.012, 0.02]) {
    final radius = math.max(1.5, part * math.min(w, h));
    final core = Uint8List(n);
    for (var i = 0; i < n; i++) {
      if (region[i] != 0 && dist[i] > radius) core[i] = 1;
    }
    final start = _nearest(core, w, h, seed, radius.ceil() + 4);
    if (start < 0) return null;
    final out = Uint8List(n);
    var tail = 0, open = false;
    queue[tail++] = start;
    out[start] = 1;
    for (var head = 0; head < tail && !open; head++) {
      _neighbors(queue[head], w, h, (j) {
        if (core[j] == 0 || out[j] != 0) return;
        out[j] = 1;
        queue[tail++] = j;
      });
      final x = queue[head] % w, y = queue[head] ~/ w;
      open = x == 0 || y == 0 || x == w - 1 || y == h - 1;
    }
    if (open || tail < least) continue;
    // العودة إلى الحدود الأصلية بعدد الخطوات نفسه تقريباً.
    var from = 0;
    for (var step = 0; step < (radius * 1.5).ceil() + 1; step++) {
      final to = tail;
      for (var q = from; q < to; q++) {
        _neighbors(queue[q], w, h, (j) {
          if (region[j] == 0 || out[j] != 0) return;
          out[j] = 1;
          queue[tail++] = j;
        });
      }
      from = to;
    }
    return out;
  }
  return null;
}

/// يضيف ما يطابق اللون وتحيط به المنطقة من كل جهة، مثل عيون الحروف.
void _addEnclosed(Uint8List kept, Int32List label, int w, int h) {
  final n = w * h;
  final outside = Uint8List(n), queue = Int32List(n);
  var tail = 0;
  void visit(int i) {
    if (kept[i] != 0 || outside[i] != 0) return;
    outside[i] = 1;
    queue[tail++] = i;
  }

  for (var x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (var y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  for (var head = 0; head < tail; head++) {
    _neighbors(queue[head], w, h, visit);
  }
  for (var i = 0; i < n; i++) {
    if (outside[i] == 0 && label[i] != 0) kept[i] = 1;
  }
}

void _neighbors(int i, int w, int h, void Function(int) f) {
  final x = i % w, y = i ~/ w;
  if (x > 0) f(i - 1);
  if (x < w - 1) f(i + 1);
  if (y > 0) f(i - w);
  if (y < h - 1) f(i + w);
}

/// أقرب بكسل محدد في [mask] إلى النقطة، أو ‎-1.
int _nearest(Uint8List mask, int w, int h, Offset seed, int reach) {
  final sx = (seed.dx * w).floor().clamp(0, w - 1);
  final sy = (seed.dy * h).floor().clamp(0, h - 1);
  var best = -1, bestD = 1 << 30;
  for (var y = math.max(0, sy - reach); y <= math.min(h - 1, sy + reach); y++) {
    for (
      var x = math.max(0, sx - reach);
      x <= math.min(w - 1, sx + reach);
      x++
    ) {
      final d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
      if (mask[y * w + x] != 0 && d < bestD) {
        bestD = d;
        best = y * w + x;
      }
    }
  }
  return best;
}

/// قد تقع النقطة بعد تغيير المقاس على بكسل مجاور للمنطقة.
int _labelNear(List<int> label, int w, int h, Offset seed, int reach) {
  final sx = (seed.dx * w).floor().clamp(0, w - 1);
  final sy = (seed.dy * h).floor().clamp(0, h - 1);
  for (var d = 0; d <= reach; d++) {
    for (var y = math.max(0, sy - d); y <= math.min(h - 1, sy + d); y++) {
      for (var x = math.max(0, sx - d); x <= math.min(w - 1, sx + d); x++) {
        if (label[y * w + x] != 0) return label[y * w + x];
      }
    }
  }
  return 0;
}

/// بكسلات الحافة خليط من لون الكرومة ولون القالب: نقدّر نسبة الخلط ونعيد لها
/// لون القالب الصافي، فلا تبقى هالة خضراء.
void _softenEdges(
  Uint8List rgb,
  Float32List cover,
  int w,
  int h,
  (int, int, int) key,
  int Function(int) diff,
  int radius,
  int tolerance,
) {
  final edits = <(int, double, int, int, int)>[];
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final i = y * w + x;
      if (cover[i] == 1) continue;
      var near = false;
      var best = i, bestD = diff(i);
      final y0 = math.max(0, y - radius), y1 = math.min(h - 1, y + radius);
      final x0 = math.max(0, x - radius), x1 = math.min(w - 1, x + radius);
      // فحص سريع: أغلب البكسلات بعيدة عن الحافة.
      for (var v = y0; v <= y1 && !near; v++) {
        for (var u = x0; u <= x1; u++) {
          if (cover[v * w + u] == 1) {
            near = true;
            break;
          }
        }
      }
      if (!near) continue;
      final own = bestD;
      for (var v = y0; v <= y1; v++) {
        for (var u = x0; u <= x1; u++) {
          final j = v * w + u;
          if (cover[j] == 1) continue;
          final d = diff(j);
          if (d > bestD) {
            bestD = d;
            best = j;
          }
        }
      }
      if (best == i || bestD == 0) continue;
      final a = own / bestD, o = i * 4, f = best * 4;
      final k = [key.$1, key.$2, key.$3];
      // إن لم يكن اللون على الخط بين اللونين فهو تفصيل حقيقي في القالب.
      var off = 0.0;
      for (var c = 0; c < 3; c++) {
        off = math.max(
          off,
          (rgb[o + c] - (k[c] + a * (rgb[f + c] - k[c]))).abs(),
        );
      }
      if (off > 24 || a > 0.97) continue;
      edits.add((i, 1 - a, rgb[f], rgb[f + 1], rgb[f + 2]));
    }
  }
  for (final (i, m, r, g, b) in edits) {
    cover[i] = m;
    rgb[i * 4] = r;
    rgb[i * 4 + 1] = g;
    rgb[i * 4 + 2] = b;
  }
}

/// ينشر ألوان الحافة نحو الداخل، ويتدرج بها إلى متوسطها كلما ابتعدت.
void _fillInside(Uint8List rgb, Float32List cover, int w, int h) {
  final n = w * h;
  bool hollow(int i) => cover[i] > 0.94;
  final from = Int32List(n), depth = Int32List(n), queue = Int32List(n);
  var tail = 0;
  var r = 0, g = 0, b = 0, count = 0;
  for (var i = 0; i < n; i++) {
    if (hollow(i)) continue;
    var edge = false;
    _neighbors(i, w, h, (j) => edge = edge || hollow(j));
    if (!edge) continue;
    from[i] = i;
    queue[tail++] = i;
    r += rgb[i * 4];
    g += rgb[i * 4 + 1];
    b += rgb[i * 4 + 2];
    count++;
  }
  if (count == 0) return;
  final mean = [r / count, g / count, b / count];
  final reach = math.min(w, h) * 0.12;
  for (var head = 0; head < tail; head++) {
    final i = queue[head];
    if (depth[i] > 0) {
      final t = math.min(1.0, depth[i] / reach), s = from[i] * 4;
      for (var c = 0; c < 3; c++) {
        rgb[i * 4 + c] = (rgb[s + c] + (mean[c] - rgb[s + c]) * t).round();
      }
    }
    _neighbors(i, w, h, (j) {
      if (!hollow(j) || depth[j] != 0) return;
      depth[j] = depth[i] + 1;
      from[j] = from[i];
      queue[tail++] = j;
    });
  }
}

/// حدود المنطقة الشفافة نسبياً، أو null إن لم توجد.
ShapeSpec? resolveChroma(PixelImage img, ShapeSpec s) {
  final m = chromaMatte(img, ChromaKey.of(s));
  if (m == null) return null;
  final b = m.box;
  return s.copyWith(
    kind: ShapeKind.chroma,
    closed: true,
    box: Rect.fromLTRB(
      b.left / img.width,
      b.top / img.height,
      b.right / img.width,
      b.bottom / img.height,
    ),
  );
}

/// يجد مكان الفيديو في الصورة دون تدخل: شفافية PNG، ثم لون كرومة صريح، ثم أكبر
/// مساحة موحّدة اللون يحيط بها القالب من كل جهة.
ShapeSpec? autoDetectGap(PixelImage img) {
  final w = img.width, h = img.height, n = w * h, px = img.rgba;
  const start = ShapeSpec(kind: ShapeKind.chroma, box: Rect.zero);

  var clear = 0;
  final bins = Int32List(4096);
  for (var o = 0; o < px.length; o += 4) {
    if (px[o + 3] < 16) {
      clear++;
    } else {
      bins[(px[o] >> 4) << 8 | (px[o + 1] >> 4) << 4 | px[o + 2] >> 4]++;
    }
  }
  if (clear * 200 >= n) {
    final s = resolveChroma(img, start);
    if (s != null) return _framed(img, s);
  }

  var top = -1;
  for (var i = 0; i < bins.length; i++) {
    final r = (i >> 8) * 16 + 8, g = (i >> 4 & 15) * 16 + 8;
    final b = (i & 15) * 16 + 8;
    final screen =
        g - math.max(r, b) > 88 ||
        b - math.max(r, g) > 88 ||
        math.min(r, b) - g > 120;
    if (screen && (top < 0 || bins[i] > bins[top])) top = i;
  }
  if (top >= 0 && bins[top] * 50 >= n) {
    final s = resolveChroma(img, start.copyWith(key: () => _binMean(px, top)));
    // لون يملأ الصورة من كل جهاتها هو خلفية القالب لا مكان الفيديو.
    if (s != null) {
      final inner = _framed(img, s);
      if (!_wholeImage(inner.box)) return inner;
    }
  }
  return _enclosedArea(img, start);
}

/// إن كان اللون نفسه في الخلفية وداخل إطار مغلق فالمقصود ما داخل الإطار.
ShapeSpec _framed(PixelImage img, ShapeSpec s) {
  final b = s.box;
  if (b.left > 0.01 && b.top > 0.01 && b.right < 0.99 && b.bottom < 0.99) {
    return s;
  }
  final inner = _enclosedArea(
    img,
    const ShapeSpec(kind: ShapeKind.chroma, box: Rect.zero),
  );
  if (inner == null) return s;
  final x = s.key, y = inner.key;
  if (x == null || y == null) return x == y ? inner : s;
  for (final shift in const [0, 8, 16]) {
    if (((x >> shift & 255) - (y >> shift & 255)).abs() > 40) return s;
  }
  return inner.copyWith(sensitivity: s.sensitivity);
}

bool _wholeImage(Rect b) =>
    b.left < 0.02 && b.top < 0.02 && b.right > 0.98 && b.bottom > 0.98;

int _binMean(Uint8List px, int bin) {
  var r = 0, g = 0, b = 0, n = 0;
  for (var o = 0; o < px.length; o += 4) {
    if ((px[o] >> 4) << 8 | (px[o + 1] >> 4) << 4 | px[o + 2] >> 4 != bin) {
      continue;
    }
    r += px[o];
    g += px[o + 1];
    b += px[o + 2];
    n++;
  }
  return (r ~/ n) << 16 | (g ~/ n) << 8 | b ~/ n;
}

ShapeSpec? _enclosedArea(PixelImage img, ShapeSpec start) {
  // نسخة صغيرة تكفي للبحث.
  final step = math.max(1, (math.max(img.width, img.height) / 270).ceil());
  final w = img.width ~/ step, h = img.height ~/ step;
  if (w < 8 || h < 8) return null;
  final small = Uint8List(w * h * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      final o = (y * step * img.width + x * step) * 4;
      small.setRange((y * w + x) * 4, (y * w + x) * 4 + 4, img.rgba, o);
    }
  }
  final mini = PixelImage(small, w, h);
  final seen = Uint8List(w * h);
  const grid = 16, tolerance = 22;
  var bestArea = w * h ~/ 25;
  Offset? seed;
  for (var gy = 0; gy < grid; gy++) {
    for (var gx = 0; gx < grid; gx++) {
      final sx = ((gx + 0.5) * w / grid).floor();
      final sy = ((gy + 0.5) * h / grid).floor();
      if (seen[sy * w + sx] != 0) continue;
      final m = floodFill(mini, sx, sy, tolerance);
      var area = 0, border = false;
      var l = w, r = 0, t = h, b = 0;
      for (var i = 0; i < m.length; i++) {
        if (m[i] == 0) continue;
        seen[i] = 1;
        area++;
        final x = i % w, y = i ~/ w;
        if (x == 0 || y == 0 || x == w - 1 || y == h - 1) border = true;
        l = math.min(l, x);
        r = math.max(r, x + 1);
        t = math.min(t, y);
        b = math.max(b, y + 1);
      }
      if (border || area <= bestArea || area < (r - l) * (b - t) * 0.45) {
        continue;
      }
      bestArea = area;
      seed = Offset((sx + 0.5) / w, (sy + 0.5) / h);
    }
  }
  if (seed == null) return null;
  return resolveChroma(
    img,
    start.copyWith(
      seed: seed,
      everywhere: false,
      sensitivity: (tolerance - 2) / 120,
      key: () => colorAt(img, seed!),
    ),
  );
}

/// متوسط اللون حول نقطة نسبية، أو null إن كانت شفافة.
int? colorAt(PixelImage img, Offset p) {
  final w = img.width, h = img.height;
  final cx = (p.dx * w).floor().clamp(0, w - 1);
  final cy = (p.dy * h).floor().clamp(0, h - 1);
  if (img.rgba[(cy * w + cx) * 4 + 3] < 16) return null;
  var r = 0, g = 0, b = 0, n = 0;
  for (var y = math.max(0, cy - 1); y <= math.min(h - 1, cy + 1); y++) {
    for (var x = math.max(0, cx - 1); x <= math.min(w - 1, cx + 1); x++) {
      final o = (y * w + x) * 4;
      r += img.rgba[o];
      g += img.rgba[o + 1];
      b += img.rgba[o + 2];
      n++;
    }
  }
  return (r ~/ n) << 16 | (g ~/ n) << 8 | b ~/ n;
}

/// يعيد ضبط الشكل بعد استبدال الصورة. الأشكال الهندسية تبقى كما هي، والمنطقة
/// الشفافة يُبحث عنها في الصورة الجديدة.
ShapeSpec refitShape((PixelImage, ShapeSpec) a) {
  final (img, s) = a;
  if (s.kind != ShapeKind.chroma) return s;
  return resolveChroma(img, s) ??
      autoDetectGap(img) ??
      s.copyWith(kind: ShapeKind.rect);
}
