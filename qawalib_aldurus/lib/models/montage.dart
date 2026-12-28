import 'dart:math' as math;

/// كيف تُحدَّد مدة الفيديو الناتج.
enum LengthMode { clip, repeat, sound, custom }

/// ماذا يحدث للصورة إن كانت المدة المطلوبة أطول من المقطع.
enum ExtendMode { loop, slow, freeze }

/// جزء من ملف، بالمللي ثانية من بدايته.
class Piece {
  const Piece(this.start, this.end);
  final int start;
  final int end;
  int get length => end - start;

  @override
  bool operator ==(Object other) =>
      other is Piece && other.start == start && other.end == end;
  @override
  int get hashCode => Object.hash(start, end);
  @override
  String toString() => '$start-$end';
}

/// أقصر جزء مسموح.
const minPieceMs = 200;

/// أقصى تأخير لبداية الصوت المضاف.
const maxDelayMs = 3600000;

/// أجزاء صالحة لملف مدته [source]: مرتّبة ولا تتداخل. القائمة الفارغة تعني
/// الملف كاملاً.
List<Piece> validPieces(List<Piece> pieces, int source) {
  final least = math.min(minPieceMs, source);
  final out = <Piece>[];
  var from = 0;
  for (final p in pieces) {
    final a = p.start.clamp(from, source).toInt();
    final b = p.end.clamp(from, source).toInt();
    if (b - a < least) continue;
    out.add(Piece(a, b));
    from = b;
  }
  return out.isEmpty ? [Piece(0, source)] : out;
}

/// رقم الجزء عند اللحظة [at] من الأجزاء موصولةً، وموضعها في الملف.
(int, int) locate(List<Piece> pieces, num at) {
  var base = 0;
  for (var i = 0; i < pieces.length; i++) {
    final p = pieces[i];
    if (at < base + p.length || i == pieces.length - 1) {
      return (i, (p.start + at - base).round().clamp(p.start, p.end).toInt());
    }
    base += p.length;
  }
  return (0, 0);
}

int totalOf(Iterable<Piece> pieces) =>
    pieces.fold(0, (sum, p) => sum + p.length);

/// أين يبدأ الجزء [index] من الأجزاء موصولةً.
int offsetOf(List<Piece> pieces, int index) => totalOf(pieces.take(index));

/// يقسم الجزء عند [at]، أو null إن كان القسم قريباً جداً من أحد طرفيه.
List<Piece>? splitPieces(List<Piece> pieces, num at) {
  final (i, ms) = locate(pieces, at);
  final p = pieces[i];
  if (ms - p.start < minPieceMs || p.end - ms < minPieceMs) return null;
  return [...pieces]
    ..replaceRange(i, i + 1, [Piece(p.start, ms), Piece(ms, p.end)]);
}

/// يدمج الأجزاء المتصلة في الملف: القسم دون حذف لا يحتاج قفزاً ولا قصاً.
List<Piece> joinPieces(List<Piece> pieces) {
  final out = <Piece>[];
  for (final p in pieces) {
    out.isNotEmpty && out.last.end == p.start
        ? out.last = Piece(out.last.start, p.end)
        : out.add(p);
  }
  return out;
}

/// صوت بديل أو مضاف، من ملف صوتي أو من فيديو آخر.
class SoundTrack {
  const SoundTrack({
    required this.path,
    required this.name,
    required this.durationMs,
    this.pieces = const [],
    this.delayMs = 0,
    this.volume = 1,
  });

  final String path;
  final String name;
  final int durationMs;

  /// الأجزاء المستخدمة من الصوت؛ فارغة = كله.
  final List<Piece> pieces;

  /// متى يبدأ الصوت على الخط الزمني.
  final int delayMs;
  final double volume;

  List<Piece> get parts => validPieces(pieces, math.max(1, durationMs));
  int get playableMs => totalOf(parts);
  int get endMs => delayMs + playableMs;

  SoundTrack copyWith({List<Piece>? pieces, int? delayMs, double? volume}) =>
      SoundTrack(
        path: path,
        name: name,
        durationMs: durationMs,
        pieces: pieces ?? this.pieces,
        delayMs: delayMs ?? this.delayMs,
        volume: volume ?? this.volume,
      );
}

/// إعدادات الزمن والصوت للفيديو الحالي. كل الأوقات بالمللي ثانية.
class Montage {
  const Montage({
    this.pieces = const [],
    this.speed = 1,
    this.length = LengthMode.clip,
    this.repeats = 2,
    this.customMs = 60000,
    this.extend = ExtendMode.loop,
    this.muted = false,
    this.volume = 1,
    this.sound,
  });

  /// أقصر مدة للناتج.
  static const minTotalMs = 500;
  static const minSpeed = 0.25, maxSpeed = 3.0;

  /// الأجزاء المستخدمة من الفيديو؛ فارغة = كله.
  final List<Piece> pieces;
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
    List<Piece>? pieces,
    double? speed,
    LengthMode? length,
    int? repeats,
    int? customMs,
    ExtendMode? extend,
    bool? muted,
    double? volume,
    SoundTrack? Function()? sound,
  }) => Montage(
    pieces: pieces ?? this.pieces,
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
    required this.pieces,
    required this.runs,
    required this.clipMs,
    required this.speed,
    required this.playedMs,
    required this.totalMs,
    required this.loops,
    required this.freezeMs,
  });

  factory MontagePlan.of(Montage m, int sourceMs) {
    final source = math.max(1, sourceMs);
    final pieces = validPieces(m.pieces, source);
    final clip = totalOf(pieces);
    var speed = m.speed;
    var played = math.max(1, (clip / speed).round());
    final sound = m.sound?.endMs ?? 0;
    final int total = switch (m.length) {
      LengthMode.clip => played,
      LengthMode.repeat => played * math.max(1, m.repeats),
      LengthMode.sound => sound >= Montage.minTotalMs ? sound : played,
      LengthMode.custom => math.max(Montage.minTotalMs, m.customMs),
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
      pieces: pieces,
      runs: joinPieces(pieces),
      clipMs: clip,
      speed: speed,
      playedMs: played,
      totalMs: total,
      loops: longer && extend == ExtendMode.loop,
      freezeMs: longer && extend == ExtendMode.freeze ? total - played : 0,
    );
  }

  final int sourceMs;

  /// الأجزاء كما قسمها المستخدم.
  final List<Piece> pieces;

  /// الأجزاء بعد دمج المتصل منها: بين كل اثنين قفزة في الملف.
  final List<Piece> runs;

  /// طول ما يُستخدم من الفيديو الأصلي.
  final int clipMs;

  /// السرعة الفعلية بعد حساب الإبطاء.
  final double speed;

  /// كم يستغرق المقطع مرة واحدة في الناتج.
  final int playedMs;
  final int totalMs;
  final bool loops;
  final int freezeMs;

  double get repeats => totalMs / playedMs;
  bool get isTrimmed => clipMs < sourceMs;

  /// رقم التكرار عند اللحظة [t].
  int loopAt(int t) => loops ? t ~/ playedMs : 0;

  /// موضع اللحظة [t] من الناتج داخل الأجزاء موصولةً.
  double clipAt(int t) =>
      (loops ? t % playedMs : math.min(t, playedMs)) * speed;

  /// يتغير كلما وجب أن يقفز المشغّل: جزء جديد أو تكرار جديد.
  int segmentAt(int t) => loopAt(t) * runs.length + locate(runs, clipAt(t)).$1;

  /// اللحظة في الفيديو الأصلي المقابلة للحظة [t] من الناتج.
  int sourceAt(int t) => locate(runs, clipAt(t)).$2;
}
