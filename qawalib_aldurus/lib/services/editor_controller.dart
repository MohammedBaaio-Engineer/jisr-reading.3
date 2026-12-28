import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:video_player/video_player.dart';

import '../app.dart' show mediaTools;
import '../core/chroma.dart';
import '../core/placement.dart';
import '../core/top_layer.dart';
import '../models/effects.dart';
import '../models/lesson_template.dart';
import '../models/montage.dart';
import '../models/shape_spec.dart';
import '../models/side_layout.dart';
import '../models/video_framing.dart';
import 'export_service.dart';
import 'image_loader.dart';
import 'timeline_player.dart';

/// الملف المختار لا يحوي صوتاً.
class NoSoundException implements Exception {}

/// مقطع محدد على الخط الزمني: مساره ورقمه.
typedef ClipRef = ({bool sound, int index});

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

  /// يشغّل الفيديو والصوت المضاف على زمن الناتج.
  TimelinePlayer? player;
  VideoPlayerController? get video => player?.video;
  String? videoPath;

  Montage _montage = const Montage();
  Montage get montage => _montage;

  /// صور شريط الفيديو موزّعة على مدته بالتساوي، وموجة الصوت المضاف.
  static const thumbCount = 14;
  List<ui.Image?> thumbs = List.filled(thumbCount, null);
  ui.Image? waveform;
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

  SideLayout? get side => SideLayout.of(_template.shape, _template.effects);

  /// القالب قبل اختيار التخطيط الجانبي، للرجوع إليه.
  LessonTemplate? _beforeSide;

  /// ‏null يعيد الفراغ السابق.
  void setSide(SideLayout? layout) {
    final wasSide = side != null;
    if (layout == null) {
      if (!wasSide) return;
      final old = _beforeSide;
      _template = _template.copyWith(
        shape: old?.shape ?? const ShapeSpec.initial(),
        framing: old?.framing ?? VideoFraming(crop: _template.framing.crop),
        effects: _template.effects.copyWith(
          fadeSide: old?.effects.fadeSide ?? FadeSide.none,
          fadeAmount: old?.effects.fadeAmount,
        ),
      );
    } else {
      if (!wasSide) _beforeSide = _template;
      _template = _template.copyWith(
        shape: layout.shape,
        effects: layout.applyTo(_template.effects),
        // الموضع السابق كان محسوباً على فراغ آخر.
        framing: wasSide ? null : VideoFraming(crop: _template.framing.crop),
      );
    }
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

  /// يملأ الفيديو الفراغ كله.
  void coverGap() => _setFraming(VideoFraming(crop: _template.framing.crop));

  /// يظهر الفيديو كاملاً داخل الفراغ.
  void containInGap() {
    final p = placement;
    if (p == null) return;
    final w = gap.width / p.crop.width, h = gap.height / p.crop.height;
    _setFraming(
      VideoFraming(crop: _template.framing.crop)
          .copyWith(zoom: math.min(w, h) / math.max(w, h)),
    );
  }

  void setZoom(double zoom) => transform(
    placement?.dst.center ?? gap.center,
    ui.Offset.zero,
    zoom / _template.framing.zoom,
  );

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
    _beforeSide = null;
    _dirty = true;
    await _loadBase();
    final px = _base?.pixels;
    if (px != null && !_disposed) {
      final shape = await compute(refitShape, (px, _template.shape));
      if (_disposed) return false;
      setShape(shape);
    }
    return (img.width / img.height / before - 1).abs() > 0.02;
  }

  /// المشغّلان يعملان معاً، فلا يجوز أن يوقف أحدهما الآخر.
  static VideoPlayerController _open(String path) => VideoPlayerController.file(
    File(path),
    videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true),
  );

  Future<void> setVideo(String path) async {
    final next = _open(path);
    try {
      await next.initialize();
      if (next.value.size.isEmpty) throw StateError('no video track');
    } catch (_) {
      await next.dispose();
      rethrow;
    }
    if (_disposed) return next.dispose();
    final old = player;
    _clearHistory();
    _montage = _montage.forNewVideo();
    final p = player = TimelinePlayer(next, _montage);
    videoPath = path;
    _setThumbs(List.filled(thumbCount, null));
    _notify();
    old?.dispose();
    final sound = _montage.sound;
    if (sound != null) {
      final s = _open(sound.path);
      await s.initialize();
      if (_disposed || player != p) return s.dispose();
      await p.setSound(s);
    }
    unawaited(_loadThumbs(path, next.value.duration.inMilliseconds));
    await p.play();
  }

  Future<void> _loadThumbs(String path, int durationMs) async {
    for (var i = 0; i < thumbCount; i++) {
      final at = (durationMs * (i + 0.5) / thumbCount).round();
      final image = await mediaTools.thumbnail(path, at);
      if (_disposed || videoPath != path) {
        image?.dispose();
        return;
      }
      if (image == null) continue;
      thumbs = [...thumbs]..[i] = image;
      _notify();
    }
  }

  void _setThumbs(List<ui.Image?> v) {
    for (final t in thumbs) {
      t?.dispose();
    }
    thumbs = v;
  }

  // ---- القص والتراجع ----

  final _undo = <Montage>[], _redo = <Montage>[];
  DateTime _lastChange = DateTime(0);
  bool get canUndo => _undo.isNotEmpty;
  bool get canRedo => _redo.isNotEmpty;

  ClipRef? _selected;
  ClipRef? get selected {
    final s = _selected;
    return s != null && s.index < piecesOf(sound: s.sound).length ? s : null;
  }

  void select(ClipRef? clip) {
    _selected = clip;
    _notify();
  }

  List<Piece> piecesOf({required bool sound}) => sound
      ? _montage.sound?.parts ?? const []
      : player?.plan.pieces ?? const [];

  /// [step] يجعل التعديل خطوة تراجع مستقلة؛ بدونها تُجمع التعديلات المتلاحقة
  /// كسحب الشرائط. [at] موضع المؤشر بعد التعديل.
  void setMontage(Montage m, {bool step = false, int? at}) {
    final now = DateTime.now();
    if (step ||
        _undo.isEmpty ||
        now.difference(_lastChange).inMilliseconds > 700) {
      _undo.add(_montage);
      if (_undo.length > 60) _undo.removeAt(0);
    }
    _lastChange = step ? DateTime(0) : now;
    _redo.clear();
    _apply(m, at);
  }

  void _apply(Montage m, [int? at]) {
    _montage = m;
    final done = player?.update(m, at: at);
    _notify();
    unawaited(done);
  }

  void undo() => _travel(_undo, _redo);
  void redo() => _travel(_redo, _undo);

  void _travel(List<Montage> from, List<Montage> to) {
    if (from.isEmpty) return;
    to.add(_montage);
    _lastChange = DateTime(0);
    _apply(from.removeLast());
  }

  /// التراجع لا يعيد فتح الملفات، فيبدأ من جديد مع كل فيديو أو صوت.
  void _clearHistory() {
    _undo.clear();
    _redo.clear();
    _selected = null;
  }

  /// موضع المؤشر داخل أجزاء المسار موصولةً، أو null إن كان خارجها.
  double? _cursor(bool sound) {
    final p = player;
    if (p == null) return null;
    if (!sound) {
      final inside = p.plan.loops || p.position < p.plan.playedMs;
      return inside ? p.plan.clipAt(p.position) : null;
    }
    final s = _montage.sound;
    if (s == null || p.position < s.delayMs || p.position >= s.endMs) {
      return null;
    }
    return (p.position - s.delayMs).toDouble();
  }

  void _setPieces(bool sound, List<Piece> v, {int? at}) => setMontage(
    sound
        ? _montage.copyWith(sound: () => _montage.sound!.copyWith(pieces: v))
        : _montage.copyWith(pieces: v),
    step: true,
    at: at,
  );

  /// يحدد الجزء الذي تحت المؤشر. يرجع false إن لم يكن تحته شيء.
  bool selectAtCursor({required bool sound}) {
    final at = _cursor(sound);
    if (at == null) return false;
    select((sound: sound, index: locate(piecesOf(sound: sound), at).$1));
    return true;
  }

  /// يقسم الجزء عند المؤشر. يرجع false إن كان المؤشر خارجه أو على طرفه.
  bool split({required bool sound}) {
    final at = _cursor(sound);
    if (at == null) return false;
    final pieces = piecesOf(sound: sound), next = splitPieces(pieces, at);
    if (next == null) return false;
    _selected = (sound: sound, index: locate(pieces, at).$1 + 1);
    _setPieces(sound, next);
    return true;
  }

  /// يحذف من الجزء ما قبل المؤشر أو ما بعده.
  bool trimAtCursor({required bool sound, required bool before}) {
    final at = _cursor(sound);
    if (at == null) return false;
    final pieces = piecesOf(sound: sound);
    final (i, ms) = locate(pieces, at);
    final p = pieces[i];
    final v = before ? Piece(ms, p.end) : Piece(p.start, ms);
    if (v.length < minPieceMs || v == p) return false;
    _selected = (sound: sound, index: i);
    _setPieces(
      sound,
      [...pieces]..[i] = v,
      // المؤشر يبقى على الصورة أو الصوت نفسه.
      at: before ? _timeOf(sound, offsetOf(pieces, i)) : null,
    );
    return true;
  }

  int _timeOf(bool sound, int offset) => sound
      ? _montage.sound!.delayMs + offset
      : (offset / player!.plan.speed).round();

  /// يحذف الجزء المحدد ويقرّب ما بعده. يرجع false إن كان الجزء الوحيد.
  bool deleteSelected() {
    final s = selected;
    if (s == null) return false;
    final pieces = piecesOf(sound: s.sound);
    if (pieces.length < 2) return false;
    _selected = null;
    _setPieces(
      s.sound,
      [...pieces]..removeAt(s.index),
      at: _timeOf(s.sound, offsetOf(pieces, s.index)),
    );
    return true;
  }

  /// يضيف صوتاً من ملف صوتي أو من فيديو آخر. أول إضافة تكتم الأصل وتجعل مدة
  /// الناتج بطول الصوت، وكلاهما قابل للتغيير بعدها.
  Future<void> setSound(String path, String name) async {
    final ms = await mediaTools.soundDuration(path);
    if (ms == null) throw NoSoundException();
    final next = _open(path);
    try {
      await next.initialize();
    } catch (_) {
      await next.dispose();
      rethrow;
    }
    final p = player;
    if (_disposed || p == null) return next.dispose();
    _clearHistory();
    final first = _montage.sound == null;
    _montage = _montage.copyWith(
      sound: () => SoundTrack(path: path, name: name, durationMs: ms),
      muted: first ? true : null,
      length: first ? LengthMode.sound : null,
    );
    waveform?.dispose();
    waveform = null;
    _notify();
    await p.update(_montage);
    await p.setSound(next);
    unawaited(_loadWave(path));
  }

  Future<void> _loadWave(String path) async {
    final image = await mediaTools.waveform(path);
    if (_disposed || _montage.sound?.path != path) return image?.dispose();
    waveform = image;
    _notify();
  }

  Future<void> removeSound() async {
    _clearHistory();
    _montage = _montage.copyWith(
      sound: () => null,
      muted: false,
      length: _montage.length == LengthMode.sound ? LengthMode.clip : null,
    );
    waveform?.dispose();
    waveform = null;
    _notify();
    await player?.setSound(null);
    await player?.update(_montage);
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
            chroma: _template.shape.kind == ShapeKind.chroma
                ? ChromaKey.of(_template.shape)
                : null,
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
    player?.dispose();
    _setThumbs(const []);
    waveform?.dispose();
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
