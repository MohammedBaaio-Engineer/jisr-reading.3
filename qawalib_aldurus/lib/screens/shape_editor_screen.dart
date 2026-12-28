import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart' show DragStartBehavior;
import 'package:material_ui/material_ui.dart';

import '../core/chroma.dart';
import '../core/magic_select.dart';
import '../core/top_layer.dart';
import '../models/effects.dart';
import '../models/shape_spec.dart';
import '../services/image_loader.dart';
import '../theme.dart';
import '../widgets/dialogs.dart';
import '../widgets/rect_drag.dart';

/// تحديد الفراغ في صورة القالب. ترجع [ShapeSpec] عند الضغط على "تم".
class ShapeEditorScreen extends StatefulWidget {
  const ShapeEditorScreen({
    super.key,
    required this.base,
    required this.initial,
    this.detect = false,
  });

  final LoadedImage base;
  final ShapeSpec initial;

  /// البحث عن مكان الفيديو تلقائياً عند الفتح.
  final bool detect;

  @override
  State<ShapeEditorScreen> createState() => _ShapeEditorScreenState();
}

class _ShapeEditorScreenState extends State<ShapeEditorScreen> {
  /// نصف قطر التقاط النقطة بالإصبع.
  static const _grab = 28.0;

  late ShapeSpec _shape = widget.initial;
  final _history = <ShapeSpec>[];

  int? _selected; // رقم النقطة أو المقبض المسحوب
  int? _pointer; // الإصبع الذي بدأ السحب
  bool _movingAll = false;
  Offset? _finger; // موضع الإصبع على اللوحة
  Offset? _focus; // النقطة التي تكبّرها العدسة، نسبية
  bool _computing = false;
  bool _computeAgain = false;

  /// الصورة بعد إزالة المنطقة الشفافة، في وضع الكرومة فقط.
  ui.Image? _cut;

  @override
  void initState() {
    super.initState();
    if (widget.detect) {
      _detect();
    } else if (_shape.kind == ShapeKind.chroma) {
      _runChroma();
    }
  }

  @override
  void dispose() {
    _cut?.dispose();
    super.dispose();
  }

  Size get _imageSize => Size(
    widget.base.pixels.width.toDouble(),
    widget.base.pixels.height.toDouble(),
  );

  List<Offset> get _handles => _shape.usesPoints
      ? _shape.points
      : _shape.kind == ShapeKind.chroma
      ? const []
      : [for (final h in RectHandle.all) h.on(_shape.box)];

  void _remember() {
    _history.add(_shape);
    if (_history.length > 60) _history.removeAt(0);
  }

  void _undo() {
    if (_history.isEmpty) return;
    setState(() {
      _shape = _history.removeLast();
      _selected = null;
    });
    if (_shape.kind == ShapeKind.chroma) _runChroma();
  }

  void _setKind(ShapeKind kind) {
    if (kind == _shape.kind) return;
    if (kind == ShapeKind.chroma) {
      _detect();
      return;
    }
    _remember();
    setState(() {
      _selected = null;
      final wasPoints = _shape.usesPoints;
      final toPoints = kind == ShapeKind.polygon || kind == ShapeKind.magic;
      if (toPoints && !wasPoints) {
        // المضلّع واللمسة التلقائية يبدآن من لوحة فارغة.
        _shape = _shape.copyWith(kind: kind, points: const [], closed: false);
      } else if (!toPoints && wasPoints && _shape.isValid) {
        final b = _shape.bounds;
        _shape = _shape.copyWith(
          kind: kind,
          box: Rect.fromLTRB(
            b.left.clamp(0, 1),
            b.top.clamp(0, 1),
            b.right.clamp(0, 1),
            b.bottom.clamp(0, 1),
          ),
        );
      } else {
        _shape = _shape.copyWith(kind: kind);
      }
    });
  }

  // ---- اللمس ----

  void _down(Offset local, Size view) {
    final n = Offset(
      (local.dx / view.width).clamp(0, 1),
      (local.dy / view.height).clamp(0, 1),
    );
    final handles = _handles;
    var best = -1;
    var bestD = _grab;
    for (var i = 0; i < handles.length; i++) {
      final d = (_toView(handles[i], view) - local).distance;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }

    // لمس النقطة الأولى يغلق المضلّع المفتوح.
    if (_shape.kind == ShapeKind.polygon &&
        !_shape.closed &&
        best == 0 &&
        _shape.points.length >= 3) {
      _remember();
      setState(() => _shape = _shape.copyWith(closed: true));
      return;
    }

    if (best >= 0) {
      _remember();
      setState(() {
        _selected = best;
        _finger = local;
        _focus = handles[best];
      });
      return;
    }

    switch (_shape.kind) {
      case ShapeKind.chroma:
        _remember();
        setState(() {
          _shape = _shape.copyWith(
            seed: n,
            key: () => colorAt(widget.base.pixels, n),
            // داخل الإطار الملموس فقط، إلا إن طلب المستخدم كل المناطق.
            everywhere: _shape.seed != null && _shape.everywhere,
          );
        });
        _runChroma(announceFailure: true);
      case ShapeKind.magic:
        _remember();
        setState(() {
          _selected = null;
          _shape = _shape.copyWith(seed: n);
        });
        _runMagic(announceFailure: true);
      case ShapeKind.polygon when !_shape.closed:
        _remember();
        setState(() {
          _shape = _shape.copyWith(points: [..._shape.points, n]);
          _selected = _shape.points.length - 1;
          _finger = local;
          _focus = n;
        });
      case ShapeKind.polygon:
        final edge = _edgeNear(local, view);
        if (edge != null) {
          _remember();
          setState(() {
            _shape = _shape.copyWith(
              points: [..._shape.points]..insert(edge + 1, n),
            );
            _selected = edge + 1;
            _finger = local;
            _focus = n;
          });
        } else {
          _startMoveAll(local, view);
        }
      case ShapeKind.rect:
      case ShapeKind.ellipse:
        _startMoveAll(local, view);
    }
  }

  void _startMoveAll(Offset local, Size view) {
    setState(() => _selected = null);
    if (!_shape.toPath(view).contains(local)) return;
    _remember();
    _movingAll = true;
  }

  int? _edgeNear(Offset local, Size view) {
    final p = _shape.points;
    var best = -1;
    var bestD = _grab * 0.75;
    for (var i = 0; i < p.length; i++) {
      final d = distanceToSegment(
        local,
        _toView(p[i], view),
        _toView(p[(i + 1) % p.length], view),
      );
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best < 0 ? null : best;
  }

  void _move(DragUpdateDetails e, Size view) {
    final d = Offset(e.delta.dx / view.width, e.delta.dy / view.height);
    if (_movingAll) {
      setState(() {
        if (_shape.usesPoints) {
          final b = _shape.bounds, moved = moveInside(b, d);
          final shift = moved.topLeft - b.topLeft;
          _shape = _shape.copyWith(
            points: [for (final p in _shape.points) p + shift],
          );
        } else {
          _shape = _shape.copyWith(box: moveInside(_shape.box, d));
        }
      });
      return;
    }
    final i = _selected;
    if (i == null || _finger == null) return;
    setState(() {
      _finger = e.localPosition;
      if (_shape.usesPoints) {
        final pts = [..._shape.points];
        final p = pts[i] + d;
        pts[i] = Offset(p.dx.clamp(0, 1), p.dy.clamp(0, 1));
        _shape = _shape.copyWith(points: pts);
      } else {
        _shape = _shape.copyWith(
          box: dragHandle(_shape.box, RectHandle.all[i], d),
        );
      }
      _focus = _handles[i];
    });
  }

  void _up(int pointer) {
    if (pointer != _pointer) return;
    setState(() {
      _pointer = null;
      _movingAll = false;
      _finger = null;
      _focus = null;
    });
  }

  Offset _toView(Offset n, Size view) =>
      Offset(n.dx * view.width, n.dy * view.height);

  // ---- اللمسة التلقائية ----

  Future<void> _runMagic({bool announceFailure = false}) async {
    if (_shape.seed == null) return;
    if (_computing) {
      _computeAgain = true;
      return;
    }
    setState(() => _computing = true);
    try {
      List<Offset> pts;
      do {
        _computeAgain = false;
        pts = await compute(
          magicSelect,
          MagicRequest(widget.base.pixels, _shape.seed!, _shape.sensitivity),
        );
        if (!mounted || _shape.kind != ShapeKind.magic) return;
      } while (_computeAgain);
      setState(() {
        _selected = null;
        _shape = _shape.copyWith(points: pts, closed: pts.isNotEmpty);
      });
      if (pts.isEmpty && announceFailure && mounted) {
        showMessage(
          context,
          'المنطقة صغيرة جداً. زِد الحساسية أو المس مكاناً آخر.',
        );
      }
    } finally {
      if (mounted) setState(() => _computing = false);
    }
  }

  // ---- الكرومة ----

  /// يبحث عن مكان الفيديو. إن لم يجد يفتح وضع الكرومة بانتظار لمسة.
  Future<void> _detect() async {
    if (_computing) return;
    setState(() => _computing = true);
    final found = await compute(autoDetectGap, widget.base.pixels);
    if (!mounted) return;
    _remember();
    setState(() {
      _computing = false;
      _selected = null;
      _shape =
          found ??
          _shape.copyWith(
            kind: ShapeKind.chroma,
            closed: false,
            points: const [],
            sensitivity: 0.35,
          );
    });
    if (found != null) {
      await _runChroma();
    } else {
      _setCut(null);
      showMessage(
        context,
        'لم أجد مكاناً واضحاً للفيديو. المس اللون الذي تريد إزالته، '
        'أو اختر شكلاً من الأسفل، أو ارجع واختر «جانبي».',
      );
    }
  }

  void _setCut(ui.Image? image) {
    final old = _cut;
    setState(() => _cut = image);
    old?.dispose();
  }

  Future<void> _runChroma({bool announceFailure = false}) async {
    if (_computing) {
      _computeAgain = true;
      return;
    }
    setState(() => _computing = true);
    try {
      (ShapeSpec, Uint8List)? done;
      do {
        _computeAgain = false;
        done = await compute(_cutOut, (widget.base.pixels, _shape));
        if (!mounted || _shape.kind != ShapeKind.chroma) return;
      } while (_computeAgain);
      if (done == null) {
        setState(() => _shape = _shape.copyWith(closed: false));
        _setCut(null);
        if (announceFailure) {
          showMessage(
            context,
            'المنطقة صغيرة جداً. زِد الحساسية أو المس غيرها.',
          );
        }
        return;
      }
      final px = widget.base.pixels;
      final image = await imageFromPremultiplied(done.$2, px.width, px.height);
      if (!mounted) return image.dispose();
      setState(() => _shape = done!.$1);
      _setCut(image);
    } finally {
      if (mounted) setState(() => _computing = false);
    }
  }

  // ---- الواجهة ----

  String get _hint => switch (_shape.kind) {
    ShapeKind.chroma when _shape.isValid =>
      'المربعات هي المنطقة الشفافة. المس داخل أي إطار ليصير لونه وحده شفافاً.',
    ShapeKind.chroma => 'المس داخل الإطار ليصير لونه شفافاً، ويبقى ما خارجه.',
    ShapeKind.rect || ShapeKind.ellipse =>
      'اسحب المقابض لضبط الحدود، أو اسحب من الداخل لنقل الشكل.',
    ShapeKind.polygon when !_shape.closed =>
      'المس حدود الفراغ لوضع النقاط، ثم المس النقطة الأولى للإغلاق.',
    ShapeKind.polygon => 'اسحب أي نقطة لتعديلها، أو المس ضلعاً لإضافة نقطة.',
    ShapeKind.magic when _shape.points.isEmpty =>
      'المس داخل الفراغ ليُحدَّد تلقائياً.',
    ShapeKind.magic => 'عدّل الحساسية حتى ينطبق التحديد، أو اسحب النقاط.',
  };

  @override
  Widget build(BuildContext context) {
    final canDelete =
        _shape.usesPoints &&
        _selected != null &&
        _finger == null &&
        (!_shape.closed || _shape.points.length > 3);
    return Scaffold(
      appBar: AppBar(
        title: const Text('تحديد الفراغ'),
        actions: [
          IconButton(
            tooltip: 'تراجع',
            onPressed: _history.isEmpty ? null : _undo,
            icon: const Icon(Icons.undo),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.only(end: 8),
            child: FilledButton(
              onPressed: _shape.isValid && !_computing
                  ? () => Navigator.pop(context, _shape)
                  : null,
              child: const Text('تم'),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Center(
                  child: AspectRatio(
                    aspectRatio: _imageSize.aspectRatio,
                    child: LayoutBuilder(
                      builder: (_, box) => _canvas(box.biggest),
                    ),
                  ),
                ),
              ),
            ),
            // ارتفاعات ثابتة لكل أداة: لو تغيّرت أثناء الرسم لتحرّكت الصورة
            // تحت الإصبع.
            SizedBox(
              height: 2,
              child: _computing ? const LinearProgressIndicator() : null,
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
              child: SizedBox(
                height: 44,
                child: Center(
                  child: Text(_hint, textAlign: TextAlign.center, maxLines: 2),
                ),
              ),
            ),
            if (_shape.kind == ShapeKind.magic ||
                _shape.kind == ShapeKind.chroma)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    const Text('الحساسية'),
                    Expanded(
                      child: Slider(
                        value: _shape.sensitivity,
                        // شفافية الصورة نفسها لا تحتاج حساسية.
                        onChanged:
                            _shape.kind == ShapeKind.chroma &&
                                _shape.key == null
                            ? null
                            : (v) => setState(
                                () => _shape = _shape.copyWith(sensitivity: v),
                              ),
                        onChangeStart: (_) => _remember(),
                        onChangeEnd: (_) => _shape.kind == ShapeKind.chroma
                            ? _runChroma()
                            : _runMagic(),
                      ),
                    ),
                  ],
                ),
              ),
            if (_shape.kind == ShapeKind.chroma)
              SizedBox(
                height: 48,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  spacing: 8,
                  children: [
                    TextButton.icon(
                      onPressed: _computing ? null : _detect,
                      icon: const Icon(Icons.search),
                      label: const Text('تحديد تلقائي'),
                    ),
                    if (_shape.seed != null)
                      FilterChip(
                        label: const Text('هذا اللون في كل الصورة'),
                        selected: _shape.everywhere,
                        onSelected: (v) {
                          _remember();
                          setState(
                            () => _shape = _shape.copyWith(everywhere: v),
                          );
                          _runChroma();
                        },
                      ),
                  ],
                ),
              ),
            if (_shape.usesPoints)
              SizedBox(
                height: 48,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    spacing: 8,
                    children: [
                      if (!_shape.closed)
                        TextButton.icon(
                          onPressed: _shape.points.length < 3
                              ? null
                              : () {
                                  _remember();
                                  setState(
                                    () =>
                                        _shape = _shape.copyWith(closed: true),
                                  );
                                },
                          icon: const Icon(Icons.check_circle_outline),
                          label: const Text('إغلاق الشكل'),
                        ),
                      TextButton.icon(
                        onPressed: canDelete
                            ? () {
                                _remember();
                                setState(() {
                                  _shape = _shape.copyWith(
                                    points: [..._shape.points]
                                      ..removeAt(_selected!),
                                  );
                                  _selected = null;
                                });
                              }
                            : null,
                        icon: const Icon(Icons.remove_circle_outline),
                        label: const Text('حذف النقطة'),
                      ),
                      TextButton.icon(
                        onPressed: _shape.points.isEmpty
                            ? null
                            : () {
                                _remember();
                                setState(() {
                                  _shape = _shape.copyWith(
                                    points: const [],
                                    closed: false,
                                  );
                                  _selected = null;
                                });
                              },
                        icon: const Icon(Icons.delete_sweep_outlined),
                        label: const Text('مسح الكل'),
                      ),
                    ],
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(12),
              child: SegmentedButton<ShapeKind>(
                showSelectedIcon: false,
                segments: [
                  for (final (kind, icon, label) in const [
                    (ShapeKind.chroma, Icons.grid_on, 'شفافة'),
                    (ShapeKind.rect, Icons.crop_square, 'مستطيل'),
                    (ShapeKind.ellipse, Icons.circle_outlined, 'دائرة'),
                    (ShapeKind.polygon, Icons.polyline_outlined, 'مضلّع'),
                    (ShapeKind.magic, Icons.touch_app_outlined, 'لمسة'),
                  ])
                    ButtonSegment(
                      value: kind,
                      label: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Column(children: [Icon(icon), Text(label)]),
                        ),
                      ),
                    ),
                ],
                selected: {_shape.kind},
                onSelectionChanged: (s) => _setKind(s.first),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _canvas(Size view) {
    final painter = _ShapePainter(
      image: widget.base.image,
      cut: _shape.kind == ShapeKind.chroma && _shape.closed ? _cut : null,
      shape: _shape,
      handles: _handles,
      selected: _selected,
    );
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned.fill(
          // Listener يضمن التقاط أول لمسة فوراً دون انتظار مسافة السحب.
          child: Listener(
            onPointerDown: (e) {
              if (_pointer != null) return; // إصبع ثانٍ
              _pointer = e.pointer;
              _down(e.localPosition, view);
            },
            onPointerUp: (e) => _up(e.pointer),
            onPointerCancel: (e) => _up(e.pointer),
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              dragStartBehavior: DragStartBehavior.down,
              onPanUpdate: (e) => _move(e, view),
              child: CustomPaint(size: view, painter: painter),
            ),
          ),
        ),
        if (_finger != null && _focus != null)
          _magnifier(painter, _finger!, _focus!, view),
      ],
    );
  }

  /// عدسة تكبير تُظهر ما يحجبه الإصبع.
  Widget _magnifier(
    _ShapePainter painter,
    Offset finger,
    Offset focus,
    Size view,
  ) {
    const size = 128.0, zoom = 3.0;
    var top = finger.dy - size - 44;
    var left = finger.dx - size / 2;
    if (top < -16) {
      // قرب الحافة العليا ننقلها إلى جانب الإصبع.
      top = math.max(-16, finger.dy - size / 2);
      left = finger.dx < view.width / 2
          ? finger.dx + 60
          : finger.dx - size - 60;
    }
    left = left.clamp(-16.0, math.max(-16.0, view.width - size + 16));
    return Positioned(
      left: left,
      top: top,
      width: size,
      height: size,
      child: IgnorePointer(
        child: Container(
          foregroundDecoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 3),
          ),
          decoration: const BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.black,
            boxShadow: [BoxShadow(blurRadius: 12, color: Colors.black54)],
          ),
          child: ClipOval(
            child: CustomPaint(
              painter: _MagnifierPainter(painter, focus, zoom, view),
            ),
          ),
        ),
      ),
    );
  }
}

class _ShapePainter extends CustomPainter {
  const _ShapePainter({
    required this.image,
    this.cut,
    required this.shape,
    required this.handles,
    required this.selected,
  });

  final ui.Image image;
  final ui.Image? cut;
  final ShapeSpec shape;
  final List<Offset> handles;
  final int? selected;

  @override
  void paint(Canvas canvas, Size size) => paintScaled(canvas, size, 1);

  /// [zoom] تكبير اللوحة الحالي، لتبقى الخطوط والنقاط بسماكتها المعتادة.
  void paintScaled(Canvas canvas, Size size, double zoom) {
    if (shape.kind == ShapeKind.chroma) {
      final hole = cut;
      if (hole != null) _checkerboard(canvas, size);
      final img = hole ?? image;
      canvas.drawImageRect(
        img,
        Offset.zero & Size(img.width.toDouble(), img.height.toDouble()),
        Offset.zero & size,
        Paint()..filterQuality = FilterQuality.medium,
      );
      return;
    }
    canvas.drawImageRect(
      image,
      Offset.zero & Size(image.width.toDouble(), image.height.toDouble()),
      Offset.zero & size,
      Paint()..filterQuality = FilterQuality.medium,
    );
    final path = shape.toPath(size);
    if (!shape.usesPoints || shape.closed) {
      final outside = Path.combine(
        PathOperation.difference,
        Path()..addRect(Offset.zero & size),
        path,
      );
      canvas.drawPath(outside, Paint()..color = const Color(0x73000000));
    }
    final line = Paint()..style = PaintingStyle.stroke;
    canvas
      ..drawPath(
        path,
        line
          ..strokeWidth = 3.5 / zoom
          ..color = Colors.black54,
      )
      ..drawPath(
        path,
        line
          ..strokeWidth = 1.8 / zoom
          ..color = AppColors.accent,
      );

    final dense = handles.length > 24;
    for (var i = 0; i < handles.length; i++) {
      final c = Offset(handles[i].dx * size.width, handles[i].dy * size.height);
      final isFirstOpen =
          shape.kind == ShapeKind.polygon &&
          !shape.closed &&
          i == 0 &&
          handles.length >= 3;
      final r =
          (i == selected || isFirstOpen ? 9.0 : (dense ? 4.5 : 7.0)) / zoom;
      canvas
        ..drawCircle(c, r + 1.5 / zoom, Paint()..color = Colors.black54)
        ..drawCircle(
          c,
          r,
          Paint()
            ..color = i == selected
                ? const Color(0xFFFF6B3D)
                : isFirstOpen
                ? AppColors.accent
                : Colors.white,
        );
    }
  }

  void _checkerboard(Canvas canvas, Size size) {
    const cell = 9.0;
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = const Color(0xFF6E6E6E),
    );
    final gray = Paint()..color = const Color(0xFF4A4A4A);
    final path = Path();
    for (var y = 0; y * cell < size.height; y++) {
      for (var x = y % 2; x * cell < size.width; x += 2) {
        path.addRect(
          Rect.fromLTWH(
            x * cell,
            y * cell,
            math.min(cell, size.width - x * cell),
            math.min(cell, size.height - y * cell),
          ),
        );
      }
    }
    canvas.drawPath(path, gray);
  }

  @override
  bool shouldRepaint(_ShapePainter old) =>
      old.cut != cut ||
      old.shape != shape ||
      old.selected != selected ||
      old.image != image;
}

class _MagnifierPainter extends CustomPainter {
  const _MagnifierPainter(this.source, this.focus, this.zoom, this.view);

  final _ShapePainter source;
  final Offset focus;
  final double zoom;
  final Size view;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    canvas
      ..save()
      ..translate(center.dx, center.dy)
      ..scale(zoom)
      ..translate(-focus.dx * view.width, -focus.dy * view.height);
    _ShapePainter(
      image: source.image,
      shape: source.shape,
      handles: const [], // النقاط تحجب التفاصيل؛ يكفي مؤشر التصويب.
      selected: null,
    ).paintScaled(canvas, view, zoom);
    canvas.restore();
    final cross = Paint()
      ..color = const Color(0xFFFF6B3D)
      ..strokeWidth = 1.5;
    canvas
      ..drawLine(
        center - const Offset(12, 0),
        center + const Offset(12, 0),
        cross,
      )
      ..drawLine(
        center - const Offset(0, 12),
        center + const Offset(0, 12),
        cross,
      );
  }

  @override
  bool shouldRepaint(_MagnifierPainter old) => true;
}

/// في isolate: حدود المنطقة الشفافة والصورة بعد إزالتها.
(ShapeSpec, Uint8List)? _cutOut((PixelImage, ShapeSpec) a) {
  final (img, s) = a;
  final shape = resolveChroma(img, s);
  if (shape == null) return null;
  return (
    shape,
    buildTopLayer(
      TopLayerRequest(
        image: img,
        polygon: shape.toPolygon(
          Size(img.width.toDouble(), img.height.toDouble()),
        ),
        chroma: ChromaKey.of(shape),
        effects: const Effects(),
        premultiply: true,
      ),
    ),
  );
}
