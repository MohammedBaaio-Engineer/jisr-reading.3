import 'package:material_ui/material_ui.dart';

import '../models/effects.dart';

/// محتوى ألسنة المؤثرات في اللوحة السفلية.
class EdgeEffects extends StatelessWidget {
  const EdgeEffects({super.key, required this.value, required this.onChanged});
  final Effects value;
  final ValueChanged<Effects> onChanged;

  static const _sides = {
    FadeSide.none: 'بدون',
    FadeSide.top: 'أعلى',
    FadeSide.bottom: 'أسفل',
    FadeSide.right: 'يمين',
    FadeSide.left: 'يسار',
  };

  @override
  Widget build(BuildContext context) => Column(
    children: [
      EffectSlider(
        label: 'نعومة الحافة',
        value: value.feather,
        onChanged: (v) => onChanged(value.copyWith(feather: v)),
      ),
      EffectSlider(
        label: 'ظل داخلي',
        value: value.innerShadow,
        onChanged: (v) => onChanged(value.copyWith(innerShadow: v)),
      ),
      Row(
        children: [
          const SizedBox(width: 92, child: Text('تلاشي من')),
          Expanded(
            child: Wrap(
              spacing: 6,
              children: [
                for (final s in _sides.entries)
                  ChoiceChip(
                    label: Text(s.value),
                    selected: value.fadeSide == s.key,
                    onSelected: (_) =>
                        onChanged(value.copyWith(fadeSide: s.key)),
                  ),
              ],
            ),
          ),
        ],
      ),
      if (value.fadeSide != FadeSide.none)
        EffectSlider(
          label: 'مسافة التلاشي',
          value: value.fadeAmount,
          onChanged: (v) => onChanged(value.copyWith(fadeAmount: v)),
        ),
    ],
  );
}

class ColorEffects extends StatelessWidget {
  const ColorEffects({
    super.key,
    required this.value,
    required this.onChanged,
    required this.sharpenPreview,
  });
  final Effects value;
  final ValueChanged<Effects> onChanged;

  /// هل يستطيع الجهاز عرض الحدّة في المعاينة؟
  final bool sharpenPreview;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      EffectSlider(
        label: 'حرارة',
        value: value.temperature,
        bipolar: true,
        onChanged: (v) => onChanged(value.copyWith(temperature: v)),
      ),
      EffectSlider(
        label: 'تشبّع',
        value: value.saturation,
        bipolar: true,
        onChanged: (v) => onChanged(value.copyWith(saturation: v)),
      ),
      EffectSlider(
        label: 'سطوع',
        value: value.brightness,
        bipolar: true,
        onChanged: (v) => onChanged(value.copyWith(brightness: v)),
      ),
      EffectSlider(
        label: 'سيبيا',
        value: value.sepia,
        onChanged: (v) => onChanged(value.copyWith(sepia: v)),
      ),
      EffectSlider(
        label: 'حدّة',
        value: value.sharpness,
        onChanged: (v) => onChanged(value.copyWith(sharpness: v)),
      ),
      if (!sharpenPreview && value.sharpness > 0)
        const Text(
          'الحدّة لا تظهر في المعاينة على هذا الجهاز، '
          'لكنها تُطبَّق في اللقطة والتصدير.',
        ),
    ],
  );
}

/// شريط تحكم. الضغط على القيمة يعيده إلى أصله.
class EffectSlider extends StatelessWidget {
  const EffectSlider({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
    this.bipolar = false,
    this.resetTo = 0,
    this.min = 0,
    this.max = 1,
  });

  /// حدود الشريط أحادي الاتجاه.
  final double min;
  final double max;

  /// القيمة التي يعود إليها الشريط عند الضغط على الرقم.
  final double resetTo;
  final String label;
  final double value;
  final bool bipolar;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      SizedBox(width: 92, child: Text(label)),
      Expanded(
        child: Slider(
          min: bipolar ? -1 : min,
          max: max,
          value: value,
          semanticFormatterCallback: (v) => '$label ${(v * 100).round()}',
          // التصاق خفيف بالصفر في الأشرطة ثنائية الاتجاه.
          onChanged: (v) => onChanged(bipolar && v.abs() < 0.03 ? 0 : v),
        ),
      ),
      InkWell(
        onTap: value == resetTo ? null : () => onChanged(resetTo),
        child: SizedBox(
          width: 44,
          height: 36,
          child: Center(
            child: Text(
              '${(value * 100).round()}',
              textDirection: TextDirection.ltr,
            ),
          ),
        ),
      ),
    ],
  );
}
