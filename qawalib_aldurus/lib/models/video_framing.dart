import 'dart:ui';

/// قص الفيديو وتكبيره وموضعه داخل الفراغ. كل القيم نسبية فلا ترتبط بفيديو معيّن.
class VideoFraming {
  const VideoFraming({
    this.crop = const Rect.fromLTRB(0, 0, 1, 1),
    this.zoom = 1,
    this.offset = Offset.zero,
  });

  static const minZoom = 0.2;
  static const maxZoom = 8.0;

  /// الجزء المستخدم من الفيديو (0..1 من عرضه وارتفاعه).
  final Rect crop;

  /// 1 = يغطي الفراغ تماماً.
  final double zoom;

  /// إزاحة مركز الفيديو عن مركز الفراغ، كنسبة من عرض الفراغ وارتفاعه.
  final Offset offset;

  VideoFraming copyWith({Rect? crop, double? zoom, Offset? offset}) =>
      VideoFraming(
        crop: crop ?? this.crop,
        zoom: (zoom ?? this.zoom).clamp(minZoom, maxZoom),
        offset: offset ?? this.offset,
      );

  Map<String, dynamic> toJson() => {
    'crop': [crop.left, crop.top, crop.right, crop.bottom],
    'zoom': zoom,
    'offset': [offset.dx, offset.dy],
  };

  factory VideoFraming.fromJson(Map<String, dynamic> j) {
    double d(Object? v) => (v as num).toDouble();
    final c = j['crop'] as List;
    final o = j['offset'] as List;
    return VideoFraming(
      crop: Rect.fromLTRB(d(c[0]), d(c[1]), d(c[2]), d(c[3])),
      zoom: d(j['zoom']),
      offset: Offset(d(o[0]), d(o[1])),
    );
  }
}
