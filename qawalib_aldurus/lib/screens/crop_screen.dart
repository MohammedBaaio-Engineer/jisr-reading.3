import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../theme.dart';
import '../widgets/play_bar.dart';
import '../widgets/rect_drag.dart';

/// مستطيل قص الفيديو لاستبعاد الترجمة والشعارات. ترجع [Rect] نسبياً.
class CropScreen extends StatefulWidget {
  const CropScreen({super.key, required this.video, required this.initial});

  final VideoPlayerController video;
  final Rect initial;

  @override
  State<CropScreen> createState() => _CropScreenState();
}

class _CropScreenState extends State<CropScreen> {
  late Rect _crop = widget.initial;
  RectHandle? _handle;

  void _start(Offset local, Size view) {
    var best = 32.0;
    _handle = null;
    for (final h in RectHandle.all) {
      final p = h.on(_crop);
      final d =
          (Offset(p.dx * view.width, p.dy * view.height) - local).distance;
      if (d < best) {
        best = d;
        _handle = h;
      }
    }
  }

  void _update(Offset delta, Size view) {
    final d = Offset(delta.dx / view.width, delta.dy / view.height);
    setState(() {
      _crop = _handle == null
          ? moveInside(_crop, d)
          : dragHandle(_crop, _handle!, d, min: 0.1);
    });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('قص الفيديو'),
      actions: [
        TextButton(
          onPressed: () =>
              setState(() => _crop = const Rect.fromLTRB(0, 0, 1, 1)),
          child: const Text('كامل الفيديو'),
        ),
        Padding(
          padding: const EdgeInsetsDirectional.only(end: 8),
          child: FilledButton(
            onPressed: () => Navigator.pop(context, _crop),
            child: const Text('تم'),
          ),
        ),
      ],
    ),
    body: SafeArea(
      child: Column(
        children: [
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Center(
                child: AspectRatio(
                  aspectRatio: widget.video.value.size.aspectRatio,
                  child: LayoutBuilder(
                    builder: (_, box) {
                      final view = box.biggest;
                      return GestureDetector(
                        onPanDown: (e) => _start(e.localPosition, view),
                        onPanUpdate: (e) => _update(e.delta, view),
                        child: CustomPaint(
                          foregroundPainter: _CropPainter(_crop),
                          child: VideoPlayer(widget.video),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16),
            child: Text(
              'اسحب الحدود حتى تبقى الترجمة والشعارات خارج المستطيل.',
              textAlign: TextAlign.center,
            ),
          ),
          PlayBar(video: widget.video),
        ],
      ),
    ),
  );
}

class _CropPainter extends CustomPainter {
  const _CropPainter(this.crop);
  final Rect crop;

  @override
  void paint(Canvas canvas, Size size) {
    final r = Rect.fromLTRB(
      crop.left * size.width,
      crop.top * size.height,
      crop.right * size.width,
      crop.bottom * size.height,
    );
    canvas
      ..drawPath(
        Path()
          ..fillType = PathFillType.evenOdd
          ..addRect(Offset.zero & size)
          ..addRect(r),
        Paint()..color = const Color(0x99000000),
      )
      ..drawRect(
        r,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = AppColors.accent,
      );
    for (final h in RectHandle.all) {
      canvas
        ..drawCircle(h.on(r), 8.5, Paint()..color = Colors.black54)
        ..drawCircle(h.on(r), 7, Paint()..color = Colors.white);
    }
  }

  @override
  bool shouldRepaint(_CropPainter old) => old.crop != crop;
}
