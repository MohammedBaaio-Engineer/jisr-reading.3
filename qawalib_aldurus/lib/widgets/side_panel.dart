import 'package:material_ui/material_ui.dart';

import '../models/side_layout.dart';
import '../theme.dart';
import 'effects_panel.dart';

/// وضع الفيديو على جانب الصورة. [value] ‏null = غير مستخدم.
class SidePanel extends StatelessWidget {
  const SidePanel({super.key, required this.value, required this.onChanged});

  final SideLayout? value;
  final ValueChanged<SideLayout?> onChanged;

  @override
  Widget build(BuildContext context) {
    final v = value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 6,
          children: [
            for (final (side, label) in const [
              (VideoSide.right, 'يمين'),
              (VideoSide.left, 'يسار'),
              (null, 'بدون'),
            ])
              ChoiceChip(
                label: Text(label),
                selected: v?.side == side,
                onSelected: (_) => onChanged(
                  side == null
                      ? null
                      : v?.copyWith(side: side) ?? SideLayout(side),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        if (v != null) ...[
          EffectSlider(
            label: 'عرض الفيديو',
            value: v.width,
            min: SideLayout.minWidth,
            max: SideLayout.maxWidth,
            resetTo: 0.42,
            onChanged: (x) => onChanged(v.copyWith(width: x)),
          ),
          EffectSlider(
            label: 'نعومة الاندماج',
            value: v.softness,
            resetTo: 0.35,
            onChanged: (x) => onChanged(v.copyWith(softness: x)),
          ),
        ],
        Text(
          v == null
              ? 'يضع الشيخ على جانب الصورة ويترك بقيتها للعنوان والكتابة.'
              : 'حرّك الفيديو على المعاينة حتى يتوسط الشيخ المساحة.',
          style: const TextStyle(color: AppColors.dim),
        ),
      ],
    );
  }
}
