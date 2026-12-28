import 'dart:math' as math;
import 'dart:ui';

/// أي جزء من المستطيل يُسحب. القيم -1/0/1 لليسار/لا شيء/اليمين وللأعلى/الأسفل.
class RectHandle {
  const RectHandle(this.h, this.v);
  final int h;
  final int v;

  static const all = [
    RectHandle(-1, -1), RectHandle(1, -1), RectHandle(1, 1), RectHandle(-1, 1),
    RectHandle(0, -1), RectHandle(1, 0), RectHandle(0, 1), RectHandle(-1, 0), //
  ];

  Offset on(Rect r) =>
      Offset(r.center.dx + h * r.width / 2, r.center.dy + v * r.height / 2);
}

/// يحرّك مقبضاً من [r] بمقدار [d] ضمن الحدود 0..1.
Rect dragHandle(Rect r, RectHandle handle, Offset d, {double min = 0.03}) {
  var l = r.left, t = r.top, right = r.right, b = r.bottom;
  if (handle.h < 0) l = (l + d.dx).clamp(0.0, math.max(0.0, right - min));
  if (handle.h > 0) right = (right + d.dx).clamp(math.min(1.0, l + min), 1.0);
  if (handle.v < 0) t = (t + d.dy).clamp(0.0, math.max(0.0, b - min));
  if (handle.v > 0) b = (b + d.dy).clamp(math.min(1.0, t + min), 1.0);
  return Rect.fromLTRB(l, t, right, b);
}

/// يحرّك المستطيل كله ضمن الحدود 0..1.
Rect moveInside(Rect r, Offset d) => r.shift(
  Offset(d.dx.clamp(-r.left, 1 - r.right), d.dy.clamp(-r.top, 1 - r.bottom)),
);
