import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../models/montage.dart';
import '../services/editor_controller.dart';
import '../services/timeline_player.dart';
import '../theme.dart';

/// مسارات الخط الزمني، من الطبقة العليا إلى السفلى ثم الصوت.
enum Track { image, video, sound }

/// خط زمني بمؤشر ثابت في الوسط: السحب ينتقل في الزمن، والإصبعان يكبّران،
/// واللمس يحدد جزءاً، وسحب طرفيه يقصّه، والضغط المطوّل على الصوت ينقله.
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

/// بداية ونهاية كل جزء على الخط الزمني، في التكرار الأول.
List<(double, double)> _spans(List<Piece> pieces, double speed, int delay) {
  var at = 0;
  return [
    for (final p in pieces)
      (delay + at / speed, delay + (at += p.length) / speed),
  ];
}

List<(double, double)> _videoSpans(MontagePlan p) =>
    _spans(p.pieces, p.speed, 0);
List<(double, double)> _soundSpans(SoundTrack s) =>
    _spans(s.parts, 1, s.delayMs);

/// المقطع الذي تظهر مقابضه: المحدد، أو الفيديو إن كان جزءاً واحداً.
ClipRef? _active(EditorController c) =>
    c.selected ??
    (c.piecesOf(sound: false).length == 1 ? (sound: false, index: 0) : null);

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

  /// المقطع الذي يُسحب طرفه.
  ClipRef? _target;

  /// موضع الصوت عند بدء نقله بالضغط المطوّل.
  int? _moveFrom;

  List<Piece> _pieces(bool sound) => sound
      ? _montage.sound?.parts ?? const []
      : MontagePlan.of(_montage, _source).pieces;

  /// أثناء سحب الطرف الأيسر يبقى باقي المقطع ثابتاً تحت النظر.
  double get _shift {
    final t = _target;
    if (_drag != _Drag.trimStart || _pending == null || t == null) return 0;
    final cut =
        totalOf(widget.controller.piecesOf(sound: t.sound)) -
        totalOf(_pieces(t.sound));
    return t.sound ? cut.toDouble() : cut / widget.player.plan.speed;
  }

  double _x(double t, double width) =>
      width / 2 + (t - widget.player.position) * _scale(width);

  void _start(ScaleStartDetails d, double width) {
    final p = widget.player, plan = p.plan, x = _down.dx;
    _zoomAtStart = _scale(width);
    _drag = _Drag.scroll;
    final c = widget.controller, clip = _active(c);
    if (d.pointerCount == 1 &&
        clip != null &&
        _Layout.at(_down.dy) == (clip.sound ? Track.sound : Track.video)) {
      final sound = c.montage.sound;
      final (from, to) = clip.sound
          ? _soundSpans(sound!)[clip.index]
          : _videoSpans(plan)[clip.index];
      final piece = c.piecesOf(sound: clip.sound)[clip.index];
      final l = _x(from, width), r = _x(to, width);
      // داخل الجزء القصير يتقاسم المقبضان المساحة.
      final inside = math.min(10.0, (r - l) / 3);
      const reach = _Layout.handle + 10;
      if (x > l - reach && x < l + inside) {
        _drag = _Drag.trimStart;
        _exact = piece.start.toDouble();
      } else if (to <= plan.totalMs + 1 && x > r - inside && x < r + reach) {
        _drag = _Drag.trimEnd;
        _exact = piece.end.toDouble();
      }
      _target = clip;
    }
    _exact +=
        (d.localFocalPoint.dx - x) /
        _zoomAtStart *
        (_target?.sound ?? false ? 1 : plan.speed);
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
    final c = widget.controller, clip = _target!, m = c.montage;
    _exact += dx / k * (clip.sound ? 1 : p.plan.speed);
    final pieces = c.piecesOf(sound: clip.sound), i = clip.index;
    final old = pieces[i];
    // الطرف لا يتجاوز الجزء المجاور، فيمكن استرجاع ما حُذف دون تكراره.
    final int start, end;
    if (_drag == _Drag.trimStart) {
      final low = i > 0 ? pieces[i - 1].end : 0;
      start = _exact
          .round()
          .clamp(low, math.max(low, old.end - minPieceMs))
          .toInt();
      end = old.end;
    } else {
      final high = i < pieces.length - 1
          ? pieces[i + 1].start
          : clip.sound
          ? m.sound!.durationMs
          : _source;
      start = old.start;
      end = _exact
          .round()
          .clamp(math.min(high, old.start + minPieceMs), high)
          .toInt();
    }
    final next = [...pieces]..[i] = Piece(start, end);
    setState(() {
      _pending = clip.sound
          ? m.copyWith(sound: () => m.sound!.copyWith(pieces: next))
          : m.copyWith(pieces: next);
    });
    if (!clip.sound) {
      p.peek(_drag == _Drag.trimStart ? start : math.max(0, end - 40));
    }
  }

  void _end() {
    final done = _pending, shift = _shift, p = widget.player;
    // ما تحت المؤشر يبقى تحته بعد قص البداية.
    final at = _target?.sound ?? true ? null : (p.position - shift).round();
    _drag = _Drag.scroll;
    _target = null;
    if (done != null) {
      setState(() => _pending = null);
      widget.controller.setMontage(done, step: true, at: at);
    }
    if (_resume) p.play();
    _resume = false;
  }

  void _tap(Offset at, double width) {
    final track = _Layout.at(at.dy), c = widget.controller;
    if (track == null) return c.select(null);
    final t = widget.player.position + (at.dx - width / 2) / _scale(width);
    final plan = widget.player.plan, sound = c.montage.sound;
    if (track == Track.image || (track == Track.sound && sound == null)) {
      return widget.onTap(track);
    }
    final isSound = track == Track.sound;
    final inClip = !isSound && plan.loops ? t % plan.playedMs : t;
    final spans = isSound ? _soundSpans(sound!) : _videoSpans(plan);
    final i = t < 0 || t >= plan.totalMs
        ? -1
        : spans.indexWhere((s) => inClip >= s.$1 && inClip < s.$2);
    final clip = (sound: isSound, index: i);
    c.select(i < 0 || c.selected == clip ? null : clip);
  }

  // ---- نقل الصوت ----

  void _moveStart(Offset at, double width) {
    final s = widget.controller.montage.sound;
    if (s == null || _Layout.at(at.dy) != Track.sound) return;
    if (at.dx < _x(s.delayMs * 1.0, width) ||
        at.dx > _x(s.endMs * 1.0, width)) {
      return;
    }
    widget.player.pause();
    HapticFeedback.selectionClick();
    setState(() => _moveFrom = s.delayMs);
  }

  void _moveUpdate(double dx, double width) {
    final from = _moveFrom, m = widget.controller.montage;
    if (from == null) return;
    final v = (from + dx / _scale(width)).round();
    final at = widget.player.position;
    // يلتصق بالبداية وبالمؤشر حين يقترب منهما.
    final snap = 8 / _scale(width);
    final delay = v < snap
        ? 0
        : (v - at).abs() < snap
        ? at
        : v;
    setState(
      () => _pending = m.copyWith(
        sound: () => m.sound!.copyWith(delayMs: math.min(delay, maxDelayMs)),
      ),
    );
  }

  void _moveEnd() {
    if (_moveFrom == null) return;
    _moveFrom = null;
    _end();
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
              onTapUp: (d) => _tap(d.localPosition, width),
              onLongPressStart: (d) => _moveStart(d.localPosition, width),
              onLongPressMoveUpdate: (d) =>
                  _moveUpdate(d.localOffsetFromOrigin.dx, width),
              onLongPressEnd: (_) => _moveEnd(),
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
                          active: _target ?? _active(widget.controller),
                          chosen: widget.controller.selected != null,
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
    required this.active,
    required this.chosen,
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
  final ClipRef? active;

  /// المستخدم حدده، لا أنه الوحيد.
  final bool chosen;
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

  void _videoTrack(Canvas canvas, Size size, double Function(num) x0) {
    const top = _Layout.videoTop, bottom = top + _Layout.video;
    final moved = active?.sound ?? true ? 0.0 : shift;
    double x(num t) => x0(t + moved);
    final end = x0(plan.totalMs + moved);
    final loops = plan.loops ? (plan.totalMs / plan.playedMs).ceil() : 1;
    final perLoop = plan.playedMs * scale;
    final first = plan.loops ? math.max(0, ((0 - x(0)) / perLoop).floor()) : 0;
    final spans = _videoSpans(plan);
    for (var n = first; n < loops; n++) {
      final from = n * plan.playedMs;
      if (x(from) > size.width) break;
      for (final (i, (a, b)) in spans.indexed) {
        final l = x(from + a), r = math.min(x(from + b), end);
        if (r < 0 || l > size.width || r <= l) continue;
        final rect = Rect.fromLTRB(l + (n + i > 0 ? 1.5 : 0), top, r, bottom);
        _block(canvas, rect, AppColors.raised, () {
          _filmstrip(canvas, size, plan.pieces[i].start, l, rect);
          if (n > 0 && i == 0) _label(canvas, '×${n + 1}', rect.left, rect);
          if (n == 0 && chosen && active == (sound: false, index: i)) {
            _label(canvas, _seconds((b - a).round()), rect.left, rect);
          }
          if (n + i == 0 && montage.originalVolume == 0) {
            _icon(canvas, Icons.volume_off, Offset(l + 6, bottom - 18));
          }
        });
      }
    }
    if (plan.freezeMs > 0) {
      final rect = Rect.fromLTRB(x(plan.playedMs) + 1.5, top, end, bottom);
      _block(canvas, rect, AppColors.raised, () {
        _label(canvas, 'آخر صورة ثابتة', rect.left, rect);
      });
    }
    final clip = active;
    if (clip != null && !clip.sound) {
      _handles(canvas, spans[clip.index], x, end, top, bottom);
    }
  }

  static String _seconds(int ms) => ms < 60000
      ? '${(ms / 1000).toStringAsFixed(1)}s'
      : formatDuration(Duration(milliseconds: ms));

  /// [from] بداية الجزء في الملف، و [origin] موضعها على الشاشة.
  void _filmstrip(
    Canvas canvas,
    Size size,
    int from,
    double origin,
    Rect rect,
  ) {
    if (thumbs.isEmpty) return;
    final w = math.max(8.0, _Layout.video * aspect);
    final paint = Paint()..filterQuality = FilterQuality.low;
    final skip = math.max(0, ((0 - origin) / w).floor());
    for (var i = skip; origin + i * w < math.min(rect.right, size.width); i++) {
      final l = origin + i * w;
      final at = from + (i + 0.5) * w / scale * plan.speed;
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

  void _handles(
    Canvas canvas,
    (double, double) span,
    double Function(num) x,
    double end,
    double top,
    double bottom,
  ) {
    const w = _Layout.handle;
    final l = x(span.$1), r = x(span.$2);
    if (l >= end) return;
    // نهايته بعد نهاية الناتج: لا مقبض لها.
    final cut = r > end + 1;
    final right = cut ? end : r;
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
    final moved = active?.sound ?? false ? shift : 0.0;
    double at(num t) => x(t + moved);
    final end = at(plan.totalMs), spans = _soundSpans(s), parts = s.parts;
    for (final (i, (a, b)) in spans.indexed) {
      final l = at(a), r = math.min(at(b), end);
      if (r < 0 || l > size.width || r <= l) continue;
      final rect = Rect.fromLTRB(l + (i > 0 ? 1.5 : 0), top, r, bottom);
      _block(canvas, rect, AppColors.soundTrack, () {
        final wave = waveform;
        if (wave != null) {
          final k = wave.width / s.durationMs;
          canvas.drawImageRect(
            wave,
            Rect.fromLTWH(
              parts[i].start * k,
              0,
              (r - l) / scale * k,
              wave.height * 1.0,
            ),
            Rect.fromLTRB(l, top + 3, r, bottom - 3),
            Paint()
              ..filterQuality = FilterQuality.medium
              ..colorFilter = const ColorFilter.mode(
                Color(0x99B9F2D8),
                BlendMode.srcIn,
              ),
          );
        }
        final mine = chosen && active == (sound: true, index: i);
        if (mine) {
          _label(canvas, _seconds(parts[i].length), rect.left, rect);
        } else if (i == 0) {
          _label(canvas, s.name, rect.left, rect);
        }
      });
    }
    final clip = active;
    if (clip != null && clip.sound) {
      _handles(canvas, spans[clip.index], at, end, top, bottom);
    }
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
      old.active != active ||
      old.chosen != chosen ||
      old.montage != montage ||
      old.plan.totalMs != plan.totalMs ||
      old.thumbs != thumbs ||
      old.waveform != waveform ||
      old.image != image;
}
