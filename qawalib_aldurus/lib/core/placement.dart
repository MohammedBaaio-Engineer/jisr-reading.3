import 'dart:math' as math;
import 'dart:ui';

import '../models/video_framing.dart';

/// موضع الفيديو على صورة القالب. تستخدمه المعاينة والتصدير معاً.
class Placement {
  const Placement({required this.crop, required this.dst});

  /// الجزء المقصوص من الفيديو بالبكسل (أرقام زوجية).
  final Rect crop;

  /// أين يقع هذا الجزء على صورة القالب، بالبكسل.
  final Rect dst;

  /// [video] مقاس الفيديو كما يُعرض، و [gap] حدود الفراغ بالبكسل.
  factory Placement.compute(Size video, Rect gap, VideoFraming f) {
    final crop = evenCrop(video, f.crop);
    final cover =
        math.max(gap.width / crop.width, gap.height / crop.height) * f.zoom;
    final size = Size(crop.width * cover, crop.height * cover);
    final o = clampOffset(f.offset, size, gap);
    final center = gap.center + Offset(o.dx * gap.width, o.dy * gap.height);
    return Placement(
      crop: crop,
      dst: Rect.fromCenter(
        center: center,
        width: size.width,
        height: size.height,
      ),
    );
  }

  /// يمنع خروج الفيديو كله من الفراغ: يبقى منه ما يعادل عُشر الفراغ على الأقل.
  static Offset clampOffset(Offset o, Size dst, Rect gap) {
    final x = dst.width / gap.width / 2 + 0.4;
    final y = dst.height / gap.height / 2 + 0.4;
    return Offset(o.dx.clamp(-x, x), o.dy.clamp(-y, y));
  }

  bool covers(Rect gap) =>
      dst.left <= gap.left + 0.5 &&
      dst.top <= gap.top + 0.5 &&
      dst.right >= gap.right - 0.5 &&
      dst.bottom >= gap.bottom - 0.5;

  /// موضع نسخة التعبئة المموّهة. أوسع من الفراغ بمقدار انتشار التمويه حتى لا
  /// تظهر أطرافها الباهتة داخله.
  Rect fillRect(Rect gap, double sigma) {
    final area = gap.inflate(3 * sigma);
    final k = math.max(area.width / crop.width, area.height / crop.height);
    return Rect.fromCenter(
      center: gap.center,
      width: crop.width * k,
      height: crop.height * k,
    );
  }

  static Rect evenCrop(Size video, Rect n) {
    int axis(double v, double full) =>
        ((v * full / 2).round() * 2).clamp(0, (full ~/ 2) * 2);
    var l = axis(n.left, video.width), t = axis(n.top, video.height);
    var r = axis(n.right, video.width), b = axis(n.bottom, video.height);
    if (r - l < 16) {
      l = math.max(0, math.min(l, axis(1, video.width) - 16));
      r = math.min(l + 16, axis(1, video.width));
    }
    if (b - t < 16) {
      t = math.max(0, math.min(t, axis(1, video.height) - 16));
      b = math.min(t + 16, axis(1, video.height));
    }
    return Rect.fromLTRB(
      l.toDouble(),
      t.toDouble(),
      r.toDouble(),
      b.toDouble(),
    );
  }
}

/// أصغر مستطيل حدوده أرقام زوجية ويحوي [r].
Rect evenOutward(Rect r) => Rect.fromLTRB(
  (r.left / 2).floor() * 2.0,
  (r.top / 2).floor() * 2.0,
  (r.right / 2).ceil() * 2.0,
  (r.bottom / 2).ceil() * 2.0,
);
