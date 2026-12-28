import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:video_player/video_player.dart';

import '../models/montage.dart';

/// يشغّل المعاينة على زمن الفيديو الناتج لا زمن الملف الأصلي: يكرّر المقطع أو
/// يبطئه أو يثبّت آخر صورة، ويُبقي الصوت البديل متزامناً معه.
class TimelinePlayer extends ChangeNotifier {
  TimelinePlayer(this.video, Montage m)
    : _montage = m,
      plan = MontagePlan.of(m, video.value.duration.inMilliseconds) {
    _applyLevels();
  }

  final VideoPlayerController video;
  VideoPlayerController? _sound;
  Montage _montage;
  MontagePlan plan;

  /// أقصى فرق مقبول بين المشغّل والخط الزمني قبل إعادة ضبطه.
  static const _drift = 450;

  int _position = 0;
  int get position => _position;
  bool _playing = false;
  bool get playing => _playing;

  final _clock = Stopwatch();
  int _clockBase = 0;
  Timer? _timer;
  bool _busy = false;
  bool _disposed = false;
  int _loop = 0;
  DateTime _lastFix = DateTime(0);

  /// يستبدل مشغّل الصوت المضاف. يصير هذا الكائن مسؤولاً عن إغلاقه.
  Future<void> setSound(VideoPlayerController? next) async {
    final old = _sound;
    _sound = next;
    await old?.dispose();
    if (_disposed) return;
    await _applyLevels();
    await seek(_position);
  }

  Future<void> update(Montage m) async {
    _montage = m;
    plan = MontagePlan.of(m, video.value.duration.inMilliseconds);
    await _applyLevels();
    await seek(math.min(_position, plan.totalMs - 1));
  }

  Future<void> _applyLevels() async {
    await video.setVolume(_montage.originalVolume);
    await _sound?.setVolume(_montage.sound?.volume ?? 0);
    await video.setPlaybackSpeed(plan.speed);
  }

  Future<void> toggle() => _playing ? pause() : play();

  Future<void> play() async {
    if (_playing || _disposed) return;
    _playing = true;
    if (_position >= plan.totalMs - 50) _position = 0;
    _notify();
    await _sync();
    _timer ??= Timer.periodic(const Duration(milliseconds: 40), (_) => _tick());
  }

  Future<void> pause() async {
    if (!_playing) return;
    _playing = false;
    _timer?.cancel();
    _timer = null;
    _clock.stop();
    _notify();
    await video.pause();
    await _sound?.pause();
  }

  int? _queued;

  /// الطلبات المتلاحقة أثناء السحب تُدمج: ننفّذ الأخير فقط.
  Future<void> seek(int ms) async {
    _position = ms.clamp(0, math.max(0, plan.totalMs - 1)).toInt();
    _notify();
    await _sync();
  }

  /// يعرض لحظة من الفيديو الأصلي دون تحريك الخط الزمني، أثناء سحب طرف المقطع.
  Future<void> peek(int sourceMs) async {
    if (_busy || _playing || _disposed) return;
    _busy = true;
    try {
      await video.seekTo(Duration(milliseconds: sourceMs));
    } finally {
      _busy = false;
    }
    if (_queued != null) await _sync();
  }

  /// يضع المشغّلين في مكانهما الصحيح ويعيد تشغيل الساعة.
  Future<void> _sync() async {
    if (_disposed) return;
    if (_busy) {
      _queued = _position;
      return;
    }
    _busy = true;
    try {
      do {
        _queued = null;
        final at = _position;
        _loop = plan.loopAt(at);
        _clock.stop();
        final s = _sound;
        await Future.wait([
          video.seekTo(Duration(milliseconds: plan.sourceAt(at))),
          if (s != null) s.seekTo(Duration(milliseconds: _soundAt(at))),
        ]);
        if (_disposed) return;
        if (_playing) {
          // لا ننتظر رد المشغّل: على هاتف مشغول يبدأ العرض قبل وصول الرد،
          // فيتأخر الخط الزمني عنه.
          unawaited(_inClip(at) ? video.play() : video.pause());
          if (s != null) unawaited(_inSound(at) ? s.play() : s.pause());
        }
        _clockBase = at;
        _clock
          ..reset()
          ..start();
      } while (_queued != null && !_disposed);
    } finally {
      _busy = false;
      if (!_playing) _clock.stop();
    }
  }

  int _soundAt(int t) => (_montage.sound?.startMs ?? 0) + t;
  bool _inSound(int t) => t < (_montage.sound?.playableMs ?? 0);
  bool _inClip(int t) => plan.loops || t < plan.playedMs;

  void _tick() {
    if (!_playing || _busy || _disposed) return;
    final now = _clockBase + _clock.elapsedMilliseconds;
    if (now >= plan.totalMs) {
      _position = 0;
      _notify();
      unawaited(_sync());
      return;
    }
    final before = _position;
    _position = now;
    _notify();
    if (plan.loopAt(now) != _loop) {
      unawaited(_restartClip());
      return;
    }
    if (_inClip(before) && !_inClip(now)) unawaited(video.pause());
    if (_inSound(before) && !_inSound(now)) unawaited(_sound?.pause());
    _fixDrift(now);
  }

  /// بداية تكرار جديد: نعيد الفيديو وحده ولا نقطع الصوت المضاف.
  Future<void> _restartClip() async {
    _busy = true;
    try {
      _loop = plan.loopAt(_position);
      await video.seekTo(Duration(milliseconds: plan.clipStart));
      if (_playing && !_disposed) unawaited(video.play());
    } finally {
      _busy = false;
    }
    if (_queued != null) await _sync();
  }

  void _fixDrift(int now) {
    final wall = DateTime.now();
    final v = video.value, want = plan.sourceAt(now);
    // قد يصل إشعار نهاية الملف بعد أن بدأنا تكراراً جديداً، فيعيد المشغّل
    // الفيديو إلى نهايته متوقفاً.
    if (_inClip(now) &&
        !v.isPlaying &&
        v.position.inMilliseconds >= plan.sourceMs - 20 &&
        want < plan.sourceMs - 300 &&
        wall.difference(_lastFix).inMilliseconds > 300) {
      _lastFix = wall;
      unawaited(
        video.seekTo(Duration(milliseconds: want)).then((_) {
          if (_playing && !_disposed) unawaited(video.play());
        }),
      );
      return;
    }
    if (wall.difference(_lastFix).inMilliseconds < 2500) return;
    bool off(VideoPlayerController c, int want) =>
        c.value.isPlaying &&
        (c.value.position.inMilliseconds - want).abs() > _drift;
    final s = _sound;
    if (s != null && _inSound(now) && off(s, _soundAt(now))) {
      // الصوت أولى بالاستمرار: نضبط الساعة عليه بدل تقطيعه.
      _lastFix = wall;
      final real = s.value.position.inMilliseconds - _soundAt(0);
      if (real > 0 && real < plan.totalMs) {
        _clockBase = real;
        _clock.reset();
      }
    } else if (_inClip(now) && off(video, plan.sourceAt(now))) {
      _lastFix = wall;
      unawaited(video.seekTo(Duration(milliseconds: plan.sourceAt(now))));
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _timer?.cancel();
    _clock.stop();
    _sound?.dispose();
    video.dispose();
    super.dispose();
  }
}
