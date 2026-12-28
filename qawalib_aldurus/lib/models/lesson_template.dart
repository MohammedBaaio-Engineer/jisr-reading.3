import 'effects.dart';
import 'shape_spec.dart';
import 'video_framing.dart';

/// قالب كامل: الصورة + شكل الفراغ + كل الإعدادات.
class LessonTemplate {
  const LessonTemplate({
    required this.id,
    required this.name,
    required this.imagePath,
    required this.width,
    required this.height,
    required this.updatedAt,
    this.shape = const ShapeSpec.initial(),
    this.effects = const Effects(),
    this.framing = const VideoFraming(),
  });

  /// فارغ إذا لم يُحفظ القالب بعد.
  final String id;
  final String name;

  /// المسار الكامل للصورة. في JSON يُحفظ اسم الملف فقط.
  final String imagePath;

  /// مقاس الصورة بالبكسل، زوجي دائماً لأن H.264 يشترط ذلك.
  final int width;
  final int height;
  final DateTime updatedAt;
  final ShapeSpec shape;
  final Effects effects;
  final VideoFraming framing;

  bool get isSaved => id.isNotEmpty;

  LessonTemplate copyWith({
    String? id,
    String? name,
    String? imagePath,
    int? width,
    int? height,
    DateTime? updatedAt,
    ShapeSpec? shape,
    Effects? effects,
    VideoFraming? framing,
  }) => LessonTemplate(
    id: id ?? this.id,
    name: name ?? this.name,
    imagePath: imagePath ?? this.imagePath,
    width: width ?? this.width,
    height: height ?? this.height,
    updatedAt: updatedAt ?? this.updatedAt,
    shape: shape ?? this.shape,
    effects: effects ?? this.effects,
    framing: framing ?? this.framing,
  );

  Map<String, dynamic> toJson(String imageFile) => {
    'version': 1,
    'id': id,
    'name': name,
    'image': imageFile,
    'width': width,
    'height': height,
    'updatedAt': updatedAt.toIso8601String(),
    'shape': shape.toJson(),
    'effects': effects.toJson(),
    'framing': framing.toJson(),
  };

  factory LessonTemplate.fromJson(Map<String, dynamic> j, String imagePath) =>
      LessonTemplate(
        id: j['id'] as String,
        name: j['name'] as String,
        imagePath: imagePath,
        width: j['width'] as int,
        height: j['height'] as int,
        updatedAt: DateTime.parse(j['updatedAt'] as String),
        shape: ShapeSpec.fromJson(j['shape'] as Map<String, dynamic>),
        effects: Effects.fromJson(j['effects'] as Map<String, dynamic>),
        framing: VideoFraming.fromJson(j['framing'] as Map<String, dynamic>),
      );
}
