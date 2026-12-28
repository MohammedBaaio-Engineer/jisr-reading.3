import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../models/montage.dart';
import '../services/editor_controller.dart';
import '../services/timeline_player.dart';
import '../theme.dart';

/// مسارات الخط الزمني، من الطبقة العليا إلى السفلى ثم الصوت.
enum Track { image, video, sound }

/// خط زمني بمؤشر ثابت في الوسط: السحب ينتقل في الزمن، والإصبعان يكبّران،
/// وسحب طرفي المقطع يقصّه.
class TimelineView extends StatefulWidget {
  const TimelineView({
    super.key,
    required this.controller,
    required this.player,
    required this.onTap,
  });

  final EditorController controller;
  final TimelinePlayer player;
  final ValueChanged<Track> onTap;

  static const height = _Layout.height;

  @override
  State<TimelineView> createState() => _TimelineViewState();
}

abstract final class _Layout {
  static const ruler = 22.0, gap = 5.0;
  static const image = 28.0, video = 50.0, sound = 34.0;
  static const imageTop = ruler + 2;
  static const videoTop = imageTop + image + gap;
  static const soundTop = videoTop + video + gap;
  static const height = soundTop + sound + 8;
  static const handle = 14.0;
  static const labels = 34.0;

  static Track? at(double y) {
    if (y >= imageTop && y < imageTop + image) return Track.image;
    if (y >= videoTop && y < videoTop + video) return Track.video;
    if (y >= soundTop && y < soundTop + sound) return Track.sound;
    return null;
  }
}

enum _Drag { scroll, trimStart, trimEnd }

class _TimelineViewState extends State<TimelineView> {
  /// بكسل لكل مللي ثانية؛ null = يناسب العرض تلقائياً.
  double? _zoom;
  double _zoomAtStart = 1;
  _Drag _drag = _Drag.scroll;
  bool _resume = false;

  /// موضع اللمس الأول: الإيماءة لا تبدأ إلا بعد أن يتحرك الإصبع مسافة.
  Offset _down = Offset.zero;

  /// قص لم يُعتمد بعد، أثناء سحب أحد الطرفين.
  Montage? _pending;
  double _exact = 0;

  Montage get _montage => _pending ?? widget.controller.montage;
  int get _source => widget.player.video.value.duration.inMilliseconds;
  MontagePlan get _plan => MontagePlan.of(_montage, _source);

  double _scale(double width) =>
      _zoom ?? (width * 1.2 / math.max(1000, widget.player.plan.totalMs));

  /// أثناء سحب الطرف الأيسر يبقى باقي المقطع ثابتاً تحت النظر.
  double get _shift {
    if (_drag != _Drag.trimStart || _pending == null) return 0;
    final before = widget.player.plan;
    return (_plan.clipStart - before.clipStart) / before.speed;
  }

  double _x(double t, double width) =>
      width / 2 + (t - widget.player.position) * _scale(width);

  void _start(ScaleStartDetails d, double width) {
    final p = widget.player, plan = p.plan, x = _down.dx;
    _zoomAtStart = _scale(width);
    _drag = _Drag.scroll;
    if (d.pointerCount == 1 && _Layout.at(_down.dy) == Track.video) {
      final l = _x(0, width);
      final r = _x(plan.playedMs.toDouble(), width);
      const reach = _Layout.handle + 10;
      if (x > l - reach && x < l + 10) {
        _drag = _Drag.trimStart;
        _exact = plan.clipStart.toDouble();
      } else if (plan.totalMs >= plan.playedMs && x > r - 10 && x < r + reach) {
        _drag = _Drag.trimEnd;
        _exact = (plan.clipStart + plan.clipMs).toDouble();
      }
    }
    _exact += (d.localFocalPoint.dx - x) / _zoomAtStart * plan.speed;
    _resume = p.playing && _drag == _Drag.scroll;
    p.pause();
  }

  void _update(ScaleUpdateDetails d, double width) {
    final p = widget.player, k = _scale(width), dx = d.focalPointDelta.dx;
    if (_drag == _Drag.scroll) {
      if (d.pointerCount > 1) {
        setState(
          () => _zoom = (_zoomAtStart * d.scale).clamp(
            width * 0.4 / math.max(1000, p.plan.totalMs),
            0.25,
          ),
        );
      }
      if (dx != 0) p.seek((p.position - dx / k).round());
      return;
    }
    _exact += dx / k * p.plan.speed;
    final m = widget.controller.montage, plan = p.plan;
    final least = math.min(Montage.minClipMs, _source);
    setState(() {
      if (_drag == _Drag.trimStart) {
        final end = plan.clipStart + plan.clipMs;
        final v = _exact.round().clamp(0, end - least).toInt();
        _pending = m.copyWith(trimStart: v);
        p.peek(v);
      } else {
        final v = _exact.round().clamp(plan.clipStart + least, _source).toInt();
        _pending = m.copyWith(trimEnd: v);
        p.peek(math.max(0, v - 40));
      }
    });
  }

  void _end() {
    final done = _pending;
    if (done != null) {
      setState(() => _pending = null);
      widget.controller.setMontage(done);
    }
    _drag = _Drag.scroll;
    if (_resume) widget.player.play();
    _resume = false;
  }

  @override
  Widget build(BuildContext context) => Directionality(
    // الزمن يسير من اليسار إلى اليمين كما في برامج المونتاج.
    textDirection: TextDirection.ltr,
    child: SizedBox(
      height: _Layout.height,
      child: LayoutBuilder(
        builder: (context, box) {
          final width = box.maxWidth;
          return Listener(
            onPointerDown: (e) => _down = e.localPosition,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapUp: (d) {
                final t = _Layout.at(d.localPosition.dy);
                if (t != null) widget.onTap(t);
              },
              onScaleStart: (d) => _start(d, width),
              onScaleUpdate: (d) => _update(d, width),
              onScaleEnd: (_) => _end(),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: ListenableBuilder(
                      listenable: widget.player,
                      builder: (_, _) => CustomPaint(
                        painter: _TimelinePainter(
                          plan: _plan,
                          montage: _montage,
                          position: widget.player.position,
                          scale: _scale(width),
                          shift: _shift,
                          thumbs: widget.controller.thumbs,
                          aspect: widget.player.video.value.aspectRatio,
                          image: widget.controller.base?.image,
                          waveform: widget.controller.waveform,
                        ),
                      ),
                    ),
                  ),
                  const Positioned(
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: _Layout.labels,
                    child: IgnorePointer(child: _TrackIcons()),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    ),
  );
}

class _TrackIcons extends StatelessWidget {
  const _TrackIcons();

  @override
  Widget build(BuildContext context) {
    Widget icon(IconData i, double top, double height) => Positioned(
      top: top,
      height: height,
      left: 0,
      right: 0,
      child: Icon(i, size: 17, color: AppColors.dim),
    );
    return ColoredBox(
      color: AppColors.surface,
      child: Stack(
        children: [
          icon(Icons.image_outlined, _Layout.imageTop, _Layout.image),
          icon(Icons.movie_outlined, _Layout.videoTop, _Layout.video),
          icon(Icons.music_note, _Layout.soundTop, _Layout.sound),
        ],
      ),
    );
  }
}

class _TimelinePainter extends CustomPainter {
  const _TimelinePainter({
    required this.plan,
    required this.montage,
    required this.position,
    required this.scale,
    required this.shift,
    required this.thumbs,
    required this.aspect,
    required this.image,
    required this.waveform,
  });

  final MontagePlan plan;
  final Montage montage;
  final int position;
  final double scale;
  final double shift;
  final List<ui.Image?> thumbs;
  final double aspect;
  final ui.Image? image;
  final ui.Image? waveform;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    double x(num t) => size.width / 2 + (t - position) * scale;
    final end = x(plan.totalMs);

    _ruler(canvas, size, x);
    _imageTrack(canvas, size, x(0), end);
    _videoTrack(canvas, size, x);
    _soundTrack(canvas, size, x);

    // المؤشر.
    final cx = size.width / 2;
    canvas.drawRRect(
      RRect.fromLTRBR(
        cx - 1,
        _Layout.ruler - 6,
        cx + 1,
        size.height - 2,
        const Radius.circular(1),
      ),
      Paint()..color = Colors.white,
    );
  }

  void _ruler(Canvas canvas, Size size, double Function(num) x) {
    const steps = [
      500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, //
      120000, 300000, 600000, 1800000, 3600000,
    ];
    final step = steps.firstWhere(
      (s) => s * scale >= 62,
      orElse: () => steps.last,
    );
    final from = math.max(0, position - size.width / 2 / scale);
    final to = position + size.width / 2 / scale;
    final dot = Paint()..color = AppColors.line;
    for (var t = (from ~/ step) * step; t <= to; t += step) {
      final label = step < 1000
          ? '${(t / 1000).toStringAsFixed(1)}s'
          : formatDuration(Duration(milliseconds: t));
      _text(canvas, label, Offset(x(t), 5), AppColors.dim, 10, center: true);
      canvas.drawCircle(Offset(x(t + step / 2), 11), 1.2, dot);
    }
  }

  void _imageTrack(Canvas canvas, Size size, double l, double r) {
    final rect = Rect.fromLTRB(
      l,
      _Layout.imageTop,
      r,
      _Layout.imageTop + _Layout.image,
    );
    _block(canvas, rect, AppColors.imageTrack, () {
      final img = image;
      var left = math.max(l, 0.0);
      if (img != null) {
        final h = rect.height, w = h * img.width / img.height;
        canvas.drawImageRect(
          img,
          Offset.zero & Size(img.width * 1.0, img.height * 1.0),
          Rect.fromLTWH(l, rect.top, w, h),
          Paint()..filterQuality = FilterQuality.medium,
        );
        left = math.max(left, l + w);
      }
      _label(canvas, 'صورة القالب', left, rect);
    });
  }

  void _videoTrack(Canvas canvas, Size size, double Function(num) x) {
    const top = _Layout.videoTop, bottom = top + _Layout.video;
    final blocks = plan.loops ? (plan.totalMs / plan.playedMs).ceil() : 1;
    final perBlock = plan.playedMs * scale;
    final first = plan.loops ? math.max(0, ((0 - x(0)) / perBlock).floor()) : 0;
    for (var i = first; i < blocks; i++) {
      final from = i * plan.playedMs;
      if (x(from) > size.width) break;
      final l = x(from) + (i == 0 ? shift * scale : 0);
      final r = math.min(
        x(from + plan.playedMs) + (i == 0 ? shift * scale : 0),
        math.max(x(plan.totalMs), i == 0 ? l + 1 : 0.0),
      );
      final rect = Rect.fromLTRB(l + (i > 0 ? 1.5 : 0), top, r, bottom);
      _block(canvas, rect, AppColors.raised, () {
        _filmstrip(canvas, size, l, rect);
        if (i > 0) _label(canvas, '×${i + 1}', rect.left, rect);
        if (i == 0 && montage.originalVolume == 0) {
          _icon(canvas, Icons.volume_off, Offset(l + 6, bottom - 18));
        }
      });
    }
    if (plan.freezeMs > 0) {
      final rect = Rect.fromLTRB(
        x(plan.playedMs) + 1.5,
        top,
        x(plan.totalMs),
        bottom,
      );
      _block(canvas, rect, AppColors.raised, () {
        _label(canvas, 'آخر صورة ثابتة', rect.left, rect);
      });
    }
    _handles(canvas, x);
  }

  void _filmstrip(Canvas canvas, Size size, double origin, Rect rect) {
    if (thumbs.isEmpty) return;
    final w = math.max(8.0, _Layout.video * aspect);
    final paint = Paint()..filterQuality = FilterQuality.low;
    final skip = math.max(0, ((0 - origin) / w).floor());
    for (var i = skip; origin + i * w < math.min(rect.right, size.width); i++) {
      final l = origin + i * w;
      final at = plan.clipStart + (i + 0.5) * w / scale * plan.speed;
      final n = (at / plan.sourceMs * thumbs.length).floor();
      final img = thumbs[n.clamp(0, thumbs.length - 1)];
      if (img == null) continue;
      canvas.drawImageRect(
        img,
        Offset.zero & Size(img.width * 1.0, img.height * 1.0),
        Rect.fromLTWH(l, rect.top, w, rect.height),
        paint,
      );
    }
  }

  void _handles(Canvas canvas, double Function(num) x) {
    const top = _Layout.videoTop, bottom = top + _Layout.video;
    const w = _Layout.handle;
    final l = x(0) + shift * scale, r = x(plan.playedMs) + shift * scale;
    final cut = plan.totalMs < plan.playedMs;
    final right = cut ? x(plan.totalMs) : r;
    final fill = Paint()..color = AppColors.accent;
    canvas
      ..drawRect(Rect.fromLTRB(l, top, right, top + 2), fill)
      ..drawRect(Rect.fromLTRB(l, bottom - 2, right, bottom), fill);
    void grip(double left, bool isStart) {
      canvas
        ..drawRRect(
          RRect.fromLTRBAndCorners(
            left,
            top,
            left + w,
            bottom,
            topLeft: Radius.circular(isStart ? 5 : 0),
            bottomLeft: Radius.circular(isStart ? 5 : 0),
            topRight: Radius.circular(isStart ? 0 : 5),
            bottomRight: Radius.circular(isStart ? 0 : 5),
          ),
          fill,
        )
        ..drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(
              center: Offset(left + w / 2, (top + bottom) / 2),
              width: 2.5,
              height: 16,
            ),
            const Radius.circular(2),
          ),
          Paint()..color = Colors.black,
        );
    }

    grip(l - w, true);
    if (!cut) grip(r, false);
  }

  void _soundTrack(Canvas canvas, Size size, double Function(num) x) {
    const top = _Layout.soundTop, bottom = top + _Layout.sound;
    final s = montage.sound;
    if (s == null) {
      final rect = Rect.fromLTRB(x(0), top, x(plan.totalMs), bottom);
      _block(canvas, rect, AppColors.raised, () {
        _label(canvas, 'إضافة صوت  +', rect.left, rect, dim: true);
      });
      return;
    }
    final shown = math.min(s.playableMs, plan.totalMs);
    final rect = Rect.fromLTRB(x(0), top, x(shown), bottom);
    _block(canvas, rect, AppColors.soundTrack, () {
      final wave = waveform;
      if (wave != null) {
        final k = wave.width / s.durationMs;
        canvas.drawImageRect(
          wave,
          Rect.fromLTWH(s.startMs * k, 0, shown * k, wave.height * 1.0),
          rect.deflate(3),
          Paint()
            ..filterQuality = FilterQuality.medium
            ..colorFilter = const ColorFilter.mode(
              Color(0x99B9F2D8),
              BlendMode.srcIn,
            ),
        );
      }
      _label(canvas, s.name, rect.left, rect);
    });
  }

  void _block(Canvas canvas, Rect r, Color color, VoidCallback content) {
    if (r.width <= 0) return;
    canvas
      ..save()
      ..clipRRect(RRect.fromRectAndRadius(r, const Radius.circular(4)))
      ..drawRect(r, Paint()..color = color);
    content();
    canvas.restore();
  }

  /// نص يبقى ظاهراً حتى لو خرجت بداية المقطع عن الشاشة.
  void _label(
    Canvas canvas,
    String text,
    double left,
    Rect rect, {
    bool dim = false,
  }) {
    final l = math.max(left, _Layout.labels) + 7;
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(
          fontFamily: appFont,
          fontSize: 11,
          color: dim ? AppColors.dim : Colors.white,
          shadows: const [Shadow(blurRadius: 3)],
        ),
      ),
      textDirection: TextDirection.rtl,
      maxLines: 1,
      ellipsis: '…',
    )..layout(maxWidth: 200);
    tp.paint(canvas, Offset(l, rect.center.dy - tp.height / 2));
    tp.dispose();
  }

  void _icon(Canvas canvas, IconData icon, Offset at) {
    final tp = TextPainter(
      text: TextSpan(
        text: String.fromCharCode(icon.codePoint),
        style: TextStyle(
          fontFamily: icon.fontFamily,
          package: icon.fontPackage,
          fontSize: 14,
          color: Colors.white,
          shadows: const [Shadow(blurRadius: 4)],
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, at);
    tp.dispose();
  }

  void _text(
    Canvas canvas,
    String text,
    Offset at,
    Color color,
    double size, {
    bool center = false,
  }) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(fontFamily: appFont, fontSize: size, color: color),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center ? at - Offset(tp.width / 2, 0) : at);
    tp.dispose();
  }

  @override
  bool shouldRepaint(_TimelinePainter old) =>
      old.position != position ||
      old.scale != scale ||
      old.shift != shift ||
      old.montage != montage ||
      old.plan.totalMs != plan.totalMs ||
      old.thumbs != thumbs ||
      old.waveform != waveform ||
      old.image != image;
}
