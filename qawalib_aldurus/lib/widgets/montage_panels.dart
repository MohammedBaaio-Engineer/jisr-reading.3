import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../models/montage.dart';
import '../services/editor_controller.dart' show formatDuration;
import '../theme.dart';
import 'dialogs.dart';
import 'effects_panel.dart';

/// كتم الصوت الأصلي، وإضافة صوت بديل ومستواه وقصّه ومكانه.
class SoundPanel extends StatelessWidget {
  const SoundPanel({
    super.key,
    required this.value,
    required this.onChanged,
    required this.onPickVideo,
    required this.onPickFile,
    required this.onRemove,
    required this.onCut,
    required this.videoMs,
  });

  final Montage value;
  final ValueChanged<Montage> onChanged;
  final VoidCallback onPickVideo;
  final VoidCallback onPickFile;
  final VoidCallback onRemove;

  /// يفتح الخط الزمني والصوت محدد.
  final VoidCallback onCut;

  /// مدة الفيديو في الناتج، لحدود شريط المكان.
  final int videoMs;

  @override
  Widget build(BuildContext context) {
    final s = value.sound;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          dense: true,
          title: const Text('كتم صوت الفيديو'),
          value: value.muted,
          onChanged: (v) => onChanged(value.copyWith(muted: v)),
        ),
        if (!value.muted)
          EffectSlider(
            label: 'صوت الفيديو',
            value: value.volume,
            resetTo: 1,
            onChanged: (v) => onChanged(value.copyWith(volume: v)),
          ),
        if (s == null) ...[
          const SizedBox(height: 6),
          Wrap(
            spacing: 8,
            runSpacing: 4,
            children: [
              OutlinedButton.icon(
                onPressed: onPickVideo,
                icon: const Icon(Icons.video_file_outlined),
                label: const Text('صوت من فيديو آخر'),
              ),
              OutlinedButton.icon(
                onPressed: onPickFile,
                icon: const Icon(Icons.audio_file_outlined),
                label: const Text('ملف صوتي'),
              ),
            ],
          ),
        ] else ...[
          Row(
            children: [
              const Icon(Icons.music_note, size: 18, color: AppColors.dim),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${s.name} (${formatDuration(Duration(milliseconds: s.durationMs))})',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              IconButton(
                tooltip: 'حذف الصوت المضاف',
                onPressed: onRemove,
                icon: const Icon(Icons.delete_outline),
              ),
            ],
          ),
          EffectSlider(
            label: 'مستوى الصوت',
            value: s.volume,
            resetTo: 1,
            onChanged: (v) =>
                onChanged(value.copyWith(sound: () => s.copyWith(volume: v))),
          ),
          _TimeRow(
            label: 'يبدأ عند',
            ms: s.delayMs,
            max: math.max(videoMs, s.delayMs),
            onChanged: (v) =>
                onChanged(value.copyWith(sound: () => s.copyWith(delayMs: v))),
          ),
          OutlinedButton.icon(
            onPressed: onCut,
            icon: const Icon(Icons.content_cut),
            label: const Text('قص الصوت'),
          ),
        ],
      ],
    );
  }
}

class _TimeRow extends StatefulWidget {
  const _TimeRow({
    required this.label,
    required this.ms,
    required this.max,
    required this.onChanged,
  });
  final String label;
  final int ms;
  final int max;
  final ValueChanged<int> onChanged;

  @override
  State<_TimeRow> createState() => _TimeRowState();
}

class _TimeRowState extends State<_TimeRow> {
  double? _drag;

  @override
  Widget build(BuildContext context) {
    final v = _drag ?? widget.ms.toDouble();
    return Row(
      children: [
        SizedBox(width: 92, child: Text(widget.label)),
        Expanded(
          child: Slider(
            max: widget.max.toDouble(),
            value: v.clamp(0, widget.max.toDouble()),
            onChanged: (x) => setState(() => _drag = x),
            onChangeEnd: (x) {
              setState(() => _drag = null);
              widget.onChanged(x.round());
            },
          ),
        ),
        SizedBox(
          width: 52,
          child: Text(
            formatDuration(Duration(milliseconds: v.round())),
            textAlign: TextAlign.center,
            textDirection: TextDirection.ltr,
          ),
        ),
      ],
    );
  }
}

/// مدة الناتج، وماذا يحدث إن كانت أطول من المقطع.
class LengthPanel extends StatelessWidget {
  const LengthPanel({
    super.key,
    required this.value,
    required this.plan,
    required this.onChanged,
  });

  final Montage value;
  final MontagePlan plan;
  final ValueChanged<Montage> onChanged;

  String get _summary {
    final total = formatDuration(Duration(milliseconds: plan.totalMs));
    if (plan.loops) {
      final n = plan.repeats;
      final times = n == n.roundToDouble()
          ? '${n.round()}'
          : n.toStringAsFixed(1);
      return 'المدة النهائية $total، ويتكرر المقطع $times مرة';
    }
    if (plan.freezeMs > 0) return 'المدة النهائية $total، ثم تثبت آخر صورة';
    if (plan.totalMs < plan.playedMs) {
      return 'المدة النهائية $total، ويُقطع الفيديو عندها';
    }
    if ((plan.speed - value.speed).abs() > 0.001) {
      return 'المدة النهائية $total بسرعة ${plan.speed.toStringAsFixed(2)}×';
    }
    return 'المدة النهائية $total';
  }

  @override
  Widget build(BuildContext context) {
    Widget chips<T>(
      Map<T, String> items,
      T selected,
      ValueChanged<T> onSelected,
    ) => Wrap(
      spacing: 6,
      children: [
        for (final e in items.entries)
          ChoiceChip(
            label: Text(e.value),
            selected: selected == e.key,
            onSelected: (_) => onSelected(e.key),
          ),
      ],
    );

    final free =
        value.length == LengthMode.custom || value.length == LengthMode.sound;
    final single = (plan.clipMs / value.speed).round();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        chips(
          {
            LengthMode.clip: 'طول المقطع',
            LengthMode.repeat: 'تكرار',
            if (value.sound != null) LengthMode.sound: 'طول الصوت',
            LengthMode.custom: 'مدة محددة',
          },
          value.length,
          (v) => onChanged(value.copyWith(length: v)),
        ),
        if (value.length == LengthMode.repeat)
          Row(
            children: [
              const Text('عدد المرات'),
              const SizedBox(width: 12),
              IconButton(
                tooltip: 'أقل',
                onPressed: value.repeats > 1
                    ? () =>
                          onChanged(value.copyWith(repeats: value.repeats - 1))
                    : null,
                icon: const Icon(Icons.remove),
              ),
              Text(
                '${value.repeats}',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              IconButton(
                tooltip: 'أكثر',
                onPressed: value.repeats < 500
                    ? () =>
                          onChanged(value.copyWith(repeats: value.repeats + 1))
                    : null,
                icon: const Icon(Icons.add),
              ),
            ],
          ),
        if (value.length == LengthMode.custom)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: OutlinedButton.icon(
              onPressed: () async {
                final v = await askDuration(context, value.customMs);
                if (v != null) onChanged(value.copyWith(customMs: v));
              },
              icon: const Icon(Icons.edit_outlined),
              label: Text(
                formatDuration(Duration(milliseconds: value.customMs)),
                textDirection: TextDirection.ltr,
              ),
            ),
          ),
        if (free && plan.totalMs > single + 60) ...[
          const SizedBox(height: 8),
          const Text(
            'لإكمال المدة',
            style: TextStyle(color: AppColors.dim, fontSize: 12),
          ),
          const SizedBox(height: 4),
          chips(
            const {
              ExtendMode.loop: 'تكرار المقطع',
              ExtendMode.slow: 'إبطاء',
              ExtendMode.freeze: 'تثبيت آخر صورة',
            },
            value.extend,
            (v) => onChanged(value.copyWith(extend: v)),
          ),
        ],
        const SizedBox(height: 10),
        Text(_summary),
      ],
    );
  }
}

class SpeedPanel extends StatelessWidget {
  const SpeedPanel({
    super.key,
    required this.value,
    required this.plan,
    required this.onChanged,
  });

  final Montage value;
  final MontagePlan plan;
  final ValueChanged<Montage> onChanged;

  @override
  Widget build(BuildContext context) {
    final forced = (plan.speed - value.speed).abs() > 0.001;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 6,
          children: [
            for (final v in const [0.5, 0.75, 1.0, 1.25, 1.5, 2.0])
              ChoiceChip(
                label: Text('$v×', textDirection: TextDirection.ltr),
                selected: (value.speed - v).abs() < 0.001,
                onSelected: (_) => onChanged(value.copyWith(speed: v)),
              ),
          ],
        ),
        Row(
          children: [
            Expanded(
              child: Slider(
                min: Montage.minSpeed,
                max: Montage.maxSpeed,
                value: value.speed,
                onChanged: (v) => onChanged(
                  value.copyWith(speed: (v * 20).roundToDouble() / 20),
                ),
              ),
            ),
            SizedBox(
              width: 52,
              child: Text(
                '${value.speed.toStringAsFixed(2)}×',
                textDirection: TextDirection.ltr,
              ),
            ),
          ],
        ),
        Text(
          forced
              ? 'خيار «إبطاء» في المدة يضبط السرعة الآن على '
                    '${plan.speed.toStringAsFixed(2)}×.'
              : 'تتغيّر سرعة الصوت الأصلي مع الفيديو دون تغيّر طبقته.',
          style: const TextStyle(color: AppColors.dim),
        ),
      ],
    );
  }
}
