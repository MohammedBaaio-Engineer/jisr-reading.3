import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../services/editor_controller.dart' show formatDuration;

/// تشغيل وإيقاف وتنقّل داخل الفيديو.
class PlayBar extends StatefulWidget {
  const PlayBar({super.key, required this.video});
  final VideoPlayerController video;

  @override
  State<PlayBar> createState() => _PlayBarState();
}

class _PlayBarState extends State<PlayBar> {
  double? _dragging;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
    valueListenable: widget.video,
    builder: (context, v, _) {
      final total = v.duration.inMilliseconds.toDouble();
      final at = _dragging ?? v.position.inMilliseconds.toDouble();
      return Row(
        children: [
          IconButton(
            tooltip: v.isPlaying ? 'إيقاف' : 'تشغيل',
            onPressed: () =>
                v.isPlaying ? widget.video.pause() : widget.video.play(),
            icon: Icon(v.isPlaying ? Icons.pause : Icons.play_arrow),
          ),
          Expanded(
            child: Slider(
              max: total <= 0 ? 1 : total,
              value: at.clamp(0, total <= 0 ? 1 : total),
              onChanged: total <= 0
                  ? null
                  : (x) => setState(() => _dragging = x),
              onChangeEnd: (x) async {
                await widget.video.seekTo(Duration(milliseconds: x.round()));
                if (mounted) setState(() => _dragging = null);
              },
            ),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.only(end: 16),
            child: Text(
              '${formatDuration(Duration(milliseconds: at.round()))}'
              ' / ${formatDuration(v.duration)}',
              textDirection: TextDirection.ltr,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      );
    },
  );
}
