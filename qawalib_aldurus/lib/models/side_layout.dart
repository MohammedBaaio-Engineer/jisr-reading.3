import 'dart:ui';

import 'effects.dart';
import 'shape_spec.dart';

enum VideoSide { right, left }

/// تخطيط جانبي: الفيديو بارتفاع الصورة كاملاً على أحد جانبيها، ويذوب حدّه
/// الداخلي في القالب. ليس نوعاً جديداً من الأشكال، بل مستطيل وتلاشٍ جاهزان؛
/// لذلك يُحفظ ويُعدَّل ويُصدَّر كغيره.
class SideLayout {
  const SideLayout(this.side, {this.width = 0.42, this.softness = 0.35});

  static const minWidth = 0.2, maxWidth = 0.8;

  final VideoSide side;

  /// نسبة من عرض الصورة.
  final double width;

  /// مسافة الذوبان كنسبة من عرض الفيديو؛ 0 = حد واضح.
  final double softness;

  /// يقرأ التخطيط من قالب، أو null إن لم يكن جانبياً.
  static SideLayout? of(ShapeSpec s, Effects e) {
    const eps = 0.002;
    final b = s.box;
    if (s.kind != ShapeKind.rect || b.top > eps || b.bottom < 1 - eps) {
      return null;
    }
    final atLeft = b.left < eps, atRight = b.right > 1 - eps;
    if (atLeft == atRight) return null;
    final side = atRight ? VideoSide.right : VideoSide.left;
    return SideLayout(
      side,
      width: b.width.clamp(minWidth, maxWidth),
      softness: e.fadeSide == _inner(side) ? e.fadeAmount : 0,
    );
  }

  static FadeSide _inner(VideoSide s) =>
      s == VideoSide.right ? FadeSide.left : FadeSide.right;

  SideLayout copyWith({VideoSide? side, double? width, double? softness}) =>
      SideLayout(
        side ?? this.side,
        width: width ?? this.width,
        softness: softness ?? this.softness,
      );

  ShapeSpec get shape => ShapeSpec(
    kind: ShapeKind.rect,
    box: side == VideoSide.right
        ? Rect.fromLTRB(1 - width, 0, 1, 1)
        : Rect.fromLTRB(0, 0, width, 1),
  );

  Effects applyTo(Effects e) => softness > 0
      ? e.copyWith(fadeSide: _inner(side), fadeAmount: softness)
      : e.copyWith(fadeSide: FadeSide.none);
}
