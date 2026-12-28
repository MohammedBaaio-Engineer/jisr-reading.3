import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../core/color_grade.dart';
import '../core/ffmpeg_command.dart' show blurSigma, maxSharpen;
import '../core/placement.dart';
import '../models/shape_spec.dart';
import '../services/editor_controller.dart';
import '../theme.dart';

/// المعاينة الحية، من الأسفل للأعلى: القالب، ثم الفيديو مقصوصاً بشكل الفراغ
/// (ClipPath)، ثم الطبقة العليا بما فيها من نعومة وظل وزخارف (CustomPainter).
class CompositePreview extends StatefulWidget {
  const CompositePreview({super.key, required this.controller, this.sharpen});

  final EditorController controller;

  /// مظلّل الحدّة؛ null على الأجهزة التي لا تدعمه.
  final ui.FragmentProgram? sharpen;

  @override
  State<CompositePreview> createState() => _CompositePreviewState();
}

class _CompositePreviewState extends State<CompositePreview> {
  double _lastScale = 1;
  bool _moving = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final base = c.base;
    if (base == null) {
      return Center(
        child: c.loadError != null
            ? Text(c.loadError!)
            : const CircularProgressIndicator(),
      );
    }
    return Center(
      child: AspectRatio(
        aspectRatio: c.canvasSize.aspectRatio,
        child: LayoutBuilder(
          builder: (context, box) {
            final k = box.maxWidth / c.template.width;
            final placement = c.placement;
            return GestureDetector(
              onScaleStart: (_) {
                _lastScale = 1;
                setState(() => _moving = true);
              },
              onScaleEnd: (_) => setState(() => _moving = false),
              onScaleUpdate: (d) {
                c.transform(
                  d.localFocalPoint / k,
                  d.focalPointDelta / k,
                  d.scale / _lastScale,
                );
                _lastScale = d.scale;
              },
              child: Stack(
                fit: StackFit.expand,
                clipBehavior: Clip.hardEdge,
                children: [
                  CustomPaint(painter: ImagePainter(base.image)),
                  if (placement != null)
                    ClipPath(
                      clipper: _ShapeClipper(c.template.shape),
                      child: _VideoLayer(
                        controller: c,
                        placement: placement,
                        k: k,
                        sharpen: widget.sharpen,
                      ),
                    ),
                  // قبل اختيار الفيديو نُظهر مكان الفراغ بدل فتحه.
                  if (placement != null && c.topLayer != null)
                    CustomPaint(painter: ImagePainter(c.topLayer!))
                  else
                    CustomPaint(painter: _GapHintPainter(c.template.shape)),
                  // أثناء التحريك نُظهر ما تخفيه الصورة من الفيديو.
                  if (_moving && placement != null)
                    Positioned.fromRect(
                      rect: Rect.fromLTRB(
                        placement.dst.left * k,
                        placement.dst.top * k,
                        placement.dst.right * k,
                        placement.dst.bottom * k,
                      ),
                      child: DecoratedBox(
                        position: DecorationPosition.foreground,
                        decoration: BoxDecoration(
                          border: Border.all(color: AppColors.accent),
                        ),
                        child: Opacity(
                          opacity: 0.3,
                          child: CroppedVideo(
                            video: c.video!,
                            crop: placement.crop,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _VideoLayer extends StatelessWidget {
  const _VideoLayer({
    required this.controller,
    required this.placement,
    required this.k,
    required this.sharpen,
  });

  final EditorController controller;
  final Placement placement;
  final double k;
  final ui.FragmentProgram? sharpen;

  @override
  Widget build(BuildContext context) {
    final e = controller.template.effects;
    final gap = controller.gap;
    final video = controller.video!;

    Widget layer = Stack(
      fit: StackFit.expand,
      clipBehavior: Clip.none,
      children: [
        if (e.blurFill && !placement.covers(gap))
          _blurFill(video, gap, e.blurStrength),
        Positioned.fromRect(
          rect: _scaled(placement.dst),
          child: _sharpened(
            context,
            e.sharpness,
            CroppedVideo(video: video, crop: placement.crop),
          ),
        ),
      ],
    );
    final grade = ColorGrade.from(e);
    if (!grade.isIdentity) {
      layer = ColorFiltered(
        colorFilter: ColorFilter.matrix(grade.toFlutterMatrix()),
        child: layer,
      );
    }
    return layer;
  }

  Widget _blurFill(VideoPlayerController video, Rect gap, double strength) {
    final crop = placement.crop;
    final spread = blurSigma(strength, gap);
    final sigma = spread * k;
    return Positioned.fromRect(
      rect: _scaled(placement.fillRect(gap, spread)),
      child: ImageFiltered(
        imageFilter: ui.ImageFilter.blur(
          sigmaX: sigma,
          sigmaY: sigma,
          tileMode: TileMode.clamp,
        ),
        child: CroppedVideo(video: video, crop: crop),
      ),
    );
  }

  Widget _sharpened(BuildContext context, double amount, Widget child) {
    final program = sharpen;
    if (amount <= 0 || program == null) return child;
    final dpr = MediaQuery.devicePixelRatioOf(context);
    // أول قيمتين (المقاس) يضبطهما المحرّك.
    final shader = program.fragmentShader()
      ..setFloat(2, amount * maxSharpen)
      ..setFloat(3, k * dpr);
    return ImageFiltered(
      imageFilter: ui.ImageFilter.shader(shader),
      child: child,
    );
  }

  Rect _scaled(Rect r) =>
      Rect.fromLTRB(r.left * k, r.top * k, r.right * k, r.bottom * k);
}

/// يعرض الجزء [crop] (ببكسلات الفيديو) من الفيديو مالئاً المساحة المتاحة.
class CroppedVideo extends StatelessWidget {
  const CroppedVideo({super.key, required this.video, required this.crop});

  final VideoPlayerController video;
  final Rect crop;

  @override
  Widget build(BuildContext context) {
    final size = video.value.size;
    return LayoutBuilder(
      builder: (context, box) {
        final kx = box.maxWidth / crop.width, ky = box.maxHeight / crop.height;
        return Stack(
          clipBehavior: Clip.hardEdge,
          children: [
            Positioned(
              left: -crop.left * kx,
              top: -crop.top * ky,
              width: size.width * kx,
              height: size.height * ky,
              child: VideoPlayer(video),
            ),
          ],
        );
      },
    );
  }
}

class _ShapeClipper extends CustomClipper<Path> {
  const _ShapeClipper(this.shape);
  final ShapeSpec shape;

  @override
  Path getClip(Size size) => shape.toPath(size);

  @override
  bool shouldReclip(_ShapeClipper old) => old.shape != shape;
}

/// يرسم صورة على كامل المساحة.
class ImagePainter extends CustomPainter {
  const ImagePainter(this.image);
  final ui.Image image;

  @override
  void paint(Canvas canvas, Size size) => canvas.drawImageRect(
    image,
    Offset.zero & Size(image.width.toDouble(), image.height.toDouble()),
    Offset.zero & size,
    Paint()..filterQuality = FilterQuality.medium,
  );

  @override
  bool shouldRepaint(ImagePainter old) => old.image != image;
}

class _GapHintPainter extends CustomPainter {
  const _GapHintPainter(this.shape);
  final ShapeSpec shape;

  @override
  void paint(Canvas canvas, Size size) {
    if (!shape.isValid) return;
    final path = shape.toPath(size);
    canvas
      ..drawPath(path, Paint()..color = const Color(0x40FFC22E))
      ..drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = AppColors.accent,
      );
  }

  @override
  bool shouldRepaint(_GapHintPainter old) => old.shape != shape;
}
