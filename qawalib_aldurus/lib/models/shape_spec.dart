import 'dart:math' as math;
import 'dart:ui';

/// طريقة تحديد الفراغ.
enum ShapeKind { rect, ellipse, polygon, magic, chroma }

/// شكل الفراغ. كل الإحداثيات نسبية (0..1) من عرض الصورة وارتفاعها، وهذا ما يسمح
/// باستبدال صورة القالب بمقاس مختلف مع بقاء الشكل في مكانه.
class ShapeSpec {
  const ShapeSpec({
    required this.kind,
    required this.box,
    this.points = const [],
    this.closed = false,
    this.seed,
    this.sensitivity = 0.35,
    this.key,
    this.everywhere = true,
  });

  const ShapeSpec.initial()
    : kind = ShapeKind.rect,
      box = const Rect.fromLTRB(0.2, 0.2, 0.8, 0.8),
      points = const [],
      closed = false,
      seed = null,
      sensitivity = 0.35,
      key = null,
      everywhere = true;

  final ShapeKind kind;

  /// حدود المستطيل أو البيضاوي أو المنطقة الشفافة.
  final Rect box;

  /// رؤوس المضلّع أو حدود المنطقة التي وجدتها اللمسة التلقائية.
  final List<Offset> points;

  /// هل أُغلق المضلّع، أو وُجدت المنطقة الشفافة؟
  final bool closed;

  /// مكان اللمسة التلقائية، لإعادة الحساب عند تغيير الحساسية.
  final Offset? seed;

  /// حساسية اللمسة التلقائية (0..1).
  final double sensitivity;

  /// لون الكرومة 0xRRGGBB؛ ‏null يعني شفافية الصورة نفسها.
  final int? key;

  /// إزالة كل المناطق المشابهة للّون، لا المنطقة الملموسة وحدها.
  final bool everywhere;

  bool get usesPoints => kind == ShapeKind.polygon || kind == ShapeKind.magic;

  bool get isValid {
    if (usesPoints) return closed && points.length >= 3 && _area(points) > 1e-5;
    if (kind == ShapeKind.chroma && !closed) return false;
    return box.width > 0.005 && box.height > 0.005;
  }

  ShapeSpec copyWith({
    ShapeKind? kind,
    Rect? box,
    List<Offset>? points,
    bool? closed,
    Offset? seed,
    double? sensitivity,
    int? Function()? key,
    bool? everywhere,
  }) => ShapeSpec(
    kind: kind ?? this.kind,
    box: box ?? this.box,
    points: points ?? this.points,
    closed: closed ?? this.closed,
    seed: seed ?? this.seed,
    sensitivity: sensitivity ?? this.sensitivity,
    key: key == null ? this.key : key(),
    everywhere: everywhere ?? this.everywhere,
  );

  /// حدود الشكل النسبية.
  Rect get bounds {
    if (!usesPoints) return box;
    if (points.isEmpty) return Rect.zero;
    var l = points.first.dx, r = l, t = points.first.dy, b = t;
    for (final p in points) {
      l = math.min(l, p.dx);
      r = math.max(r, p.dx);
      t = math.min(t, p.dy);
      b = math.max(b, p.dy);
    }
    return Rect.fromLTRB(l, t, r, b);
  }

  /// رؤوس الشكل بالبكسل على لوحة مقاسها [size]. البيضاوي يُقرَّب بمضلّع كثيف.
  List<Offset> toPolygon(Size size) {
    Offset scale(Offset p) => Offset(p.dx * size.width, p.dy * size.height);
    switch (kind) {
      case ShapeKind.rect:
      case ShapeKind.chroma:
        return [
          box.topLeft,
          box.topRight,
          box.bottomRight,
          box.bottomLeft,
        ].map(scale).toList();
      case ShapeKind.ellipse:
        const n = 256;
        return List.generate(n, (i) {
          final a = 2 * math.pi * i / n;
          return scale(
            box.center +
                Offset(
                  math.cos(a) * box.width / 2,
                  math.sin(a) * box.height / 2,
                ),
          );
        });
      case ShapeKind.polygon:
      case ShapeKind.magic:
        return points.map(scale).toList();
    }
  }

  /// مسار الرسم في المعاينة، مطابق للشكل المستخدم في التصدير.
  Path toPath(Size size) {
    final path = Path()..fillType = PathFillType.evenOdd;
    final poly = toPolygon(size);
    if (poly.isEmpty) return path;
    path.moveTo(poly.first.dx, poly.first.dy);
    for (final p in poly.skip(1)) {
      path.lineTo(p.dx, p.dy);
    }
    if (!usesPoints || closed) path.close();
    return path;
  }

  Map<String, dynamic> toJson() => {
    'kind': kind.name,
    'box': [box.left, box.top, box.right, box.bottom],
    'points': [
      for (final p in points) [p.dx, p.dy],
    ],
    'closed': closed,
    if (seed != null) 'seed': [seed!.dx, seed!.dy],
    'sensitivity': sensitivity,
    if (key != null) 'key': key,
    'everywhere': everywhere,
  };

  factory ShapeSpec.fromJson(Map<String, dynamic> j) {
    double d(Object? v) => (v as num).toDouble();
    final b = j['box'] as List;
    final s = j['seed'] as List?;
    return ShapeSpec(
      kind: ShapeKind.values.byName(j['kind'] as String),
      box: Rect.fromLTRB(d(b[0]), d(b[1]), d(b[2]), d(b[3])),
      points: [
        for (final p in j['points'] as List) Offset(d((p as List)[0]), d(p[1])),
      ],
      closed: j['closed'] as bool,
      seed: s == null ? null : Offset(d(s[0]), d(s[1])),
      sensitivity: d(j['sensitivity']),
      key: j['key'] as int?,
      // غير موجود في قوالب الإصدار الأول.
      everywhere: j['everywhere'] as bool? ?? true,
    );
  }

  static double _area(List<Offset> p) {
    var a = 0.0;
    for (var i = 0; i < p.length; i++) {
      final q = p[(i + 1) % p.length];
      a += p[i].dx * q.dy - q.dx * p[i].dy;
    }
    return a.abs() / 2;
  }
}
