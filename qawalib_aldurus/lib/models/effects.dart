/// الجهة التي يتلاشى منها الفيديو.
enum FadeSide { none, top, bottom, left, right }

/// قيم المؤثرات. الأشرطة أحادية الاتجاه 0..1، وثنائية الاتجاه -1..1 وصفرها محايد.
class Effects {
  const Effects({
    this.feather = 0,
    this.innerShadow = 0,
    this.fadeSide = FadeSide.none,
    this.fadeAmount = 0.3,
    this.blurFill = true,
    this.blurStrength = 0.5,
    this.temperature = 0,
    this.saturation = 0,
    this.brightness = 0,
    this.sepia = 0,
    this.sharpness = 0,
    this.keepOrnaments = false,
    this.ornamentSensitivity = 0.5,
  });

  final double feather;
  final double innerShadow;
  final FadeSide fadeSide;
  final double fadeAmount;
  final bool blurFill;
  final double blurStrength;
  final double temperature;
  final double saturation;
  final double brightness;
  final double sepia;
  final double sharpness;

  /// إبقاء زخارف القالب الواقعة داخل الفراغ فوق الفيديو.
  final bool keepOrnaments;
  final double ornamentSensitivity;

  Effects copyWith({
    double? feather,
    double? innerShadow,
    FadeSide? fadeSide,
    double? fadeAmount,
    bool? blurFill,
    double? blurStrength,
    double? temperature,
    double? saturation,
    double? brightness,
    double? sepia,
    double? sharpness,
    bool? keepOrnaments,
    double? ornamentSensitivity,
  }) => Effects(
    feather: feather ?? this.feather,
    innerShadow: innerShadow ?? this.innerShadow,
    fadeSide: fadeSide ?? this.fadeSide,
    fadeAmount: fadeAmount ?? this.fadeAmount,
    blurFill: blurFill ?? this.blurFill,
    blurStrength: blurStrength ?? this.blurStrength,
    temperature: temperature ?? this.temperature,
    saturation: saturation ?? this.saturation,
    brightness: brightness ?? this.brightness,
    sepia: sepia ?? this.sepia,
    sharpness: sharpness ?? this.sharpness,
    keepOrnaments: keepOrnaments ?? this.keepOrnaments,
    ornamentSensitivity: ornamentSensitivity ?? this.ornamentSensitivity,
  );

  Map<String, dynamic> toJson() => {
    'feather': feather,
    'innerShadow': innerShadow,
    'fadeSide': fadeSide.name,
    'fadeAmount': fadeAmount,
    'blurFill': blurFill,
    'blurStrength': blurStrength,
    'temperature': temperature,
    'saturation': saturation,
    'brightness': brightness,
    'sepia': sepia,
    'sharpness': sharpness,
    'keepOrnaments': keepOrnaments,
    'ornamentSensitivity': ornamentSensitivity,
  };

  factory Effects.fromJson(Map<String, dynamic> j) {
    double d(String k) => (j[k] as num).toDouble();
    return Effects(
      feather: d('feather'),
      innerShadow: d('innerShadow'),
      fadeSide: FadeSide.values.byName(j['fadeSide'] as String),
      fadeAmount: d('fadeAmount'),
      blurFill: j['blurFill'] as bool,
      blurStrength: d('blurStrength'),
      temperature: d('temperature'),
      saturation: d('saturation'),
      brightness: d('brightness'),
      sepia: d('sepia'),
      sharpness: d('sharpness'),
      keepOrnaments: j['keepOrnaments'] as bool,
      ornamentSensitivity: d('ornamentSensitivity'),
    );
  }
}
