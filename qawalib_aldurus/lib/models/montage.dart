import 'dart:math' as math;

/// كيف تُحدَّد مدة الفيديو الناتج.
enum LengthMode { clip, repeat, sound, custom }

/// ماذا يحدث للصورة إن كانت المدة المطلوبة أطول من المقطع.
enum ExtendMode { loop, slow, freeze }

/// صوت بديل أو مضاف، من ملف صوتي أو من فيديو آخر.
class SoundTrack {
  const SoundTrack({
    required this.path,
    required this.name,
    required this.durationMs,
    this.startMs = 0,
    this.volume = 1,
  });

  final String path;
  final String name;
  final int durationMs;

  /// من أين يبدأ الصوت.
  final int startMs;
  final double volume;

  int get playableMs => math.max(0, durationMs - startMs);

  SoundTrack copyWith({int? startMs, double? volume}) => SoundTrack(
    path: path,
    name: name,
    durationMs: durationMs,
    startMs: startMs ?? this.startMs,
    volume: volume ?? this.volume,
  );
}

/// إعدادات الزمن والصوت للفيديو الحالي. كل الأوقات بالمللي ثانية.
class Montage {
  const Montage({
    this.trimStart = 0,
    this.trimEnd,
    this.speed = 1,
    this.length = LengthMode.clip,
    this.repeats = 2,
    this.customMs = 60000,
    this.extend = ExtendMode.loop,
    this.muted = false,
    this.volume = 1,
    this.sound,
  });

  static const minClipMs = 500;
  static const minSpeed = 0.25, maxSpeed = 3.0;

  final int trimStart;

  /// null = نهاية الفيديو.
  final int? trimEnd;
  final double speed;
  final LengthMode length;
  final int repeats;
  final int customMs;
  final ExtendMode extend;

  /// كتم صوت الفيديو الأصلي.
  final bool muted;
  final double volume;
  final SoundTrack? sound;

  double get originalVolume => muted ? 0 : volume;

  Montage copyWith({
    int? trimStart,
    int? trimEnd,
    double? speed,
    LengthMode? length,
    int? repeats,
    int? customMs,
    ExtendMode? extend,
    bool? muted,
    double? volume,
    SoundTrack? Function()? sound,
  }) => Montage(
    trimStart: trimStart ?? this.trimStart,
    trimEnd: trimEnd ?? this.trimEnd,
    speed: speed ?? this.speed,
    length: length ?? this.length,
    repeats: repeats ?? this.repeats,
    customMs: customMs ?? this.customMs,
    extend: extend ?? this.extend,
    muted: muted ?? this.muted,
    volume: volume ?? this.volume,
    sound: sound == null ? this.sound : sound(),
  );

  /// الإعدادات نفسها لفيديو جديد: الصوت والمدة يبقيان، والقص يعود كاملاً.
  Montage forNewVideo() => Montage(
    speed: speed,
    length: length,
    repeats: repeats,
    customMs: customMs,
    extend: extend,
    muted: muted,
    volume: volume,
    sound: sound,
  );
}

/// نتيجة حساب [Montage] على فيديو مدته معروفة. تستخدمها المعاينة والتصدير معاً.
class MontagePlan {
  const MontagePlan._({
    required this.sourceMs,
    required this.clipStart,
    required this.clipMs,
    required this.speed,
    required this.playedMs,
    required this.totalMs,
    required this.loops,
    required this.freezeMs,
  });

  factory MontagePlan.of(Montage m, int sourceMs) {
    final source = math.max(1, sourceMs);
    final least = math.min(Montage.minClipMs, source);
    final start = m.trimStart.clamp(0, source - least).toInt();
    final end = (m.trimEnd ?? source).clamp(start + least, source).toInt();
    final clip = end - start;
    var speed = m.speed;
    var played = math.max(1, (clip / speed).round());
    final sound = m.sound?.playableMs ?? 0;
    final int total = switch (m.length) {
      LengthMode.clip => played,
      LengthMode.repeat => played * math.max(1, m.repeats),
      LengthMode.sound => sound >= Montage.minClipMs ? sound : played,
      LengthMode.custom => math.max(Montage.minClipMs, m.customMs),
    };
    // فرق أقل من إطارين لا يستحق تكراراً.
    final longer = total > played + 60;
    final extend = m.length == LengthMode.repeat ? ExtendMode.loop : m.extend;
    if (longer && extend == ExtendMode.slow) {
      speed = clip / total;
      played = total;
    }
    return MontagePlan._(
      sourceMs: source,
      clipStart: start,
      clipMs: clip,
      speed: speed,
      playedMs: played,
      totalMs: total,
      loops: longer && extend == ExtendMode.loop,
      freezeMs: longer && extend == ExtendMode.freeze ? total - played : 0,
    );
  }

  final int sourceMs;
  final int clipStart;

  /// طول الجزء المستخدم من الفيديو الأصلي.
  final int clipMs;

  /// السرعة الفعلية بعد حساب الإبطاء.
  final double speed;

  /// كم يستغرق المقطع مرة واحدة في الناتج.
  final int playedMs;
  final int totalMs;
  final bool loops;
  final int freezeMs;

  double get repeats => totalMs / playedMs;
  bool get isTrimmed => clipStart > 0 || clipMs < sourceMs;

  /// رقم التكرار عند اللحظة [t].
  int loopAt(int t) => loops ? t ~/ playedMs : 0;

  /// اللحظة في الفيديو الأصلي المقابلة للحظة [t] من الناتج.
  int sourceAt(int t) {
    final local = loops ? t % playedMs : math.min(t, playedMs);
    return math.min(clipStart + (local * speed).round(), clipStart + clipMs);
  }
}
