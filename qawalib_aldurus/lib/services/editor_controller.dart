import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:video_player/video_player.dart';

import '../core/placement.dart';
import '../core/top_layer.dart';
import '../models/effects.dart';
import '../models/lesson_template.dart';
import '../models/shape_spec.dart';
import '../models/video_framing.dart';
import 'export_service.dart';
import 'image_loader.dart';

/// حالة شاشة التحرير: القالب، وصورته المصغّرة، والطبقة العليا، والفيديو.
class EditorController extends ChangeNotifier {
  EditorController(this._template, {bool isNew = false}) : _dirty = isNew;

  LessonTemplate _template;
  LessonTemplate get template => _template;

  bool _dirty;
  bool get dirty => _dirty;

  LoadedImage? _base;
  LoadedImage? get base => _base;

  /// صورة القالب والفراغ فيها مفتوح، جاهزة للرسم فوق الفيديو.
  ui.Image? topLayer;

  VideoPlayerController? video;
  String? videoPath;
  String? loadError;

  bool _disposed = false;
  bool _building = false;
  bool _rebuildAgain = false;

  ui.Size get canvasSize =>
      ui.Size(_template.width.toDouble(), _template.height.toDouble());

  /// حدود الفراغ ببكسلات القالب.
  ui.Rect get gap {
    final b = _template.shape.bounds, s = canvasSize;
    return ui.Rect.fromLTRB(
      b.left * s.width,
      b.top * s.height,
      b.right * s.width,
      b.bottom * s.height,
    );
  }

  bool get hasVideo => video?.value.isInitialized ?? false;

  Placement? get placement => hasVideo
      ? Placement.compute(video!.value.size, gap, _template.framing)
      : null;

  SourceVideo? get sourceVideo => hasVideo
      ? SourceVideo(videoPath!, video!.value.size, video!.value.duration)
      : null;

  Future<void> init() async {
    try {
      await _loadBase();
    } catch (e) {
      loadError = 'تعذّر فتح صورة القالب.';
      _notify();
    }
  }

  Future<void> _loadBase() async {
    final loaded = await loadImage(_template.imagePath, maxSide: previewSide);
    if (_disposed) return loaded.image.dispose();
    _base?.image.dispose();
    _base = loaded;
    _notify();
    _rebuildTop();
  }

  void setShape(ShapeSpec shape) {
    _template = _template.copyWith(shape: shape);
    _changed(rebuildTop: true);
  }

  void setEffects(Effects e) {
    final old = _template.effects;
    _template = _template.copyWith(effects: e);
    // الألوان والحدّة والتعبئة تُرسم مباشرة، والباقي يحتاج بناء الطبقة العليا.
    _changed(
      rebuildTop:
          old.feather != e.feather ||
          old.innerShadow != e.innerShadow ||
          old.fadeSide != e.fadeSide ||
          old.fadeAmount != e.fadeAmount ||
          old.keepOrnaments != e.keepOrnaments ||
          old.ornamentSensitivity != e.ornamentSensitivity,
    );
  }

  void setCrop(ui.Rect crop) =>
      _setFraming(_template.framing.copyWith(crop: crop));

  void resetFraming() =>
      _setFraming(VideoFraming(crop: _template.framing.crop));

  /// إيماءة على المعاينة: [focal] و [delta] ببكسلات القالب، و [ratio] نسبة التكبير
  /// منذ آخر تحديث. يبقى ما تحت الإصبعين في مكانه.
  void transform(ui.Offset focal, ui.Offset delta, double ratio) {
    final p = placement;
    if (p == null) return;
    final f = _template.framing, g = gap;
    final zoom = (f.zoom * ratio).clamp(
      VideoFraming.minZoom,
      VideoFraming.maxZoom,
    );
    final k = zoom / f.zoom;
    final center = focal + (p.dst.center - (focal - delta)) * k;
    final offset = ui.Offset(
      (center.dx - g.center.dx) / g.width,
      (center.dy - g.center.dy) / g.height,
    );
    _setFraming(
      f.copyWith(
        zoom: zoom,
        offset: Placement.clampOffset(offset, p.dst.size * k, g),
      ),
    );
  }

  void _setFraming(VideoFraming f) {
    _template = _template.copyWith(framing: f);
    _changed(rebuildTop: false);
  }

  /// يستبدل صورة القالب ويُبقي الشكل وكل الإعدادات. يرجع true إن اختلفت نسبة
  /// الأبعاد، فقد يحتاج الشكل إلى ضبط.
  Future<bool> replaceImage(String picked) async {
    final img = await importTemplateImage(picked);
    if (_disposed) return false;
    final before = _template.width / _template.height;
    _template = _template.copyWith(
      imagePath: img.path,
      width: img.width,
      height: img.height,
    );
    _dirty = true;
    await _loadBase();
    return (img.width / img.height / before - 1).abs() > 0.02;
  }

  Future<void> setVideo(String path) async {
    final next = VideoPlayerController.file(File(path));
    try {
      await next.initialize();
      if (next.value.size.isEmpty) throw StateError('no video track');
      await next.setLooping(true);
    } catch (_) {
      await next.dispose();
      rethrow;
    }
    if (_disposed) return next.dispose();
    final old = video;
    video = next;
    videoPath = path;
    _notify();
    await old?.dispose();
    await next.play();
  }

  Future<void> togglePlay() async {
    final v = video;
    if (v == null) return;
    v.value.isPlaying ? await v.pause() : await v.play();
  }

  void markSaved(LessonTemplate saved) {
    _template = saved;
    _dirty = false;
    _notify();
  }

  void _changed({required bool rebuildTop}) {
    _dirty = true;
    _notify();
    if (rebuildTop) _rebuildTop();
  }

  /// حساب واحد في كل مرة؛ التغييرات أثناءه تُدمج في حساب أخير.
  Future<void> _rebuildTop() async {
    if (_building) {
      _rebuildAgain = true;
      return;
    }
    _building = true;
    try {
      do {
        _rebuildAgain = false;
        final px = _base?.pixels;
        if (px == null) return;
        final rgba = await compute(
          buildTopLayer,
          TopLayerRequest(
            image: px,
            polygon: _template.shape.toPolygon(
              ui.Size(px.width.toDouble(), px.height.toDouble()),
            ),
            effects: _template.effects,
            premultiply: true,
          ),
        );
        final image = await imageFromPremultiplied(rgba, px.width, px.height);
        if (_disposed) return image.dispose();
        final old = topLayer;
        topLayer = image;
        _notify();
        old?.dispose();
      } while (_rebuildAgain);
    } finally {
      _building = false;
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    video?.dispose();
    _base?.image.dispose();
    topLayer?.dispose();
    super.dispose();
  }
}

/// يحوّل مدة إلى نص مثل 3:07 أو 1:02:45.
String formatDuration(Duration d) {
  String two(int v) => v.toString().padLeft(2, '0');
  final h = d.inHours, m = d.inMinutes.remainder(60);
  final s = two(math.max(0, d.inSeconds.remainder(60)));
  return h > 0 ? '$h:${two(m)}:$s' : '$m:$s';
}
