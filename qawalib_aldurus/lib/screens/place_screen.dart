import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../models/side_layout.dart';
import '../theme.dart';

/// جواب السؤال بعد اختيار صورة جديدة: [side] ‏null = في الصورة إطار للشيخ.
class PlaceAnswer {
  const PlaceAnswer.frame() : side = null;
  const PlaceAnswer.side(SideLayout this.side);
  final SideLayout? side;
}

/// يسأل: هل في الصورة إطار للشيخ؟ ترجع [PlaceAnswer].
class PlaceScreen extends StatelessWidget {
  const PlaceScreen({super.key, required this.image});

  final ui.Image image;

  Future<void> _askSide(BuildContext context) async {
    final side = await Navigator.push<SideLayout>(
      context,
      MaterialPageRoute(builder: (_) => SideScreen(image: image)),
    );
    if (side != null && context.mounted) {
      Navigator.pop(context, PlaceAnswer.side(side));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('مكان الفيديو')),
    body: SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 130,
                  child: Center(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: RawImage(image: image, fit: BoxFit.contain),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                const _Question('هل في الصورة إطار للشيخ؟'),
                const SizedBox(height: 14),
                _Choice(
                  title: 'نعم، فيها إطار',
                  note: 'يوضع الفيديو داخل الإطار',
                  onTap: () =>
                      Navigator.pop(context, const PlaceAnswer.frame()),
                  child: const _Sample(_SamplePainter(framed: true)),
                ),
                const SizedBox(height: 12),
                _Choice(
                  title: 'لا، ليس فيها إطار',
                  note: 'يوضع الفيديو على جانب الصورة',
                  onTap: () => _askSide(context),
                  child: const _Sample(_SamplePainter(framed: false)),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// يختار الجهة على صورة المستخدم نفسها. ترجع [SideLayout].
class SideScreen extends StatefulWidget {
  const SideScreen({super.key, required this.image});

  final ui.Image image;

  @override
  State<SideScreen> createState() => _SideScreenState();
}

class _SideScreenState extends State<SideScreen> {
  var _side = VideoSide.right;

  Widget _option(VideoSide side, String label) => _Choice(
    title: side == _side ? '$label ✓' : label,
    selected: side == _side,
    onTap: () => setState(() => _side = side),
    child: AspectRatio(
      aspectRatio: widget.image.width / widget.image.height,
      child: Stack(
        fit: StackFit.expand,
        children: [
          RawImage(image: widget.image, fit: BoxFit.fill),
          CustomPaint(painter: _SidePainter(SideLayout(side))),
        ],
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final right = _option(VideoSide.right, 'يمين الصورة');
    final left = _option(VideoSide.left, 'يسار الصورة');
    // الصور الطولية والمربعة تتجاور، كل واحدة في جهتها.
    final wide = widget.image.width / widget.image.height > 1.2;
    return Scaffold(
      appBar: AppBar(title: const Text('الفيديو الجانبي')),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 420),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const _Question('في أي جهة تريد الشيخ؟'),
                        const SizedBox(height: 14),
                        if (wide) ...[
                          right,
                          const SizedBox(height: 14),
                          left,
                        ] else
                          Row(
                            children: [
                              Expanded(child: right),
                              const SizedBox(width: 12),
                              Expanded(child: left),
                            ],
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: FilledButton(
                style: FilledButton.styleFrom(
                  minimumSize: const Size.fromHeight(52),
                ),
                onPressed: () => Navigator.pop(context, SideLayout(_side)),
                child: const Text('التالي', style: TextStyle(fontSize: 17)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Question extends StatelessWidget {
  const _Question(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Text(
    text,
    textAlign: TextAlign.center,
    style: Theme.of(context).textTheme.titleLarge,
  );
}

/// بطاقة كبيرة تُضغط كلها.
class _Choice extends StatelessWidget {
  const _Choice({
    required this.title,
    required this.onTap,
    required this.child,
    this.note,
    this.selected = false,
  });

  final String title;
  final String? note;
  final bool selected;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: selected,
    child: Material(
      color: AppColors.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          width: 2,
          color: selected ? AppColors.accent : AppColors.line,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        child: Column(
          children: [
            child,
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 9, 8, 11),
              child: Column(
                children: [
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  if (note case final n?)
                    Text(
                      n,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.dim),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _Sample extends StatelessWidget {
  const _Sample(this.painter);
  final CustomPainter painter;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 10),
    child: SizedBox(
      height: 112,
      child: AspectRatio(
        aspectRatio: 16 / 9,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: CustomPaint(painter: painter),
        ),
      ),
    ),
  );
}

const _room = Color(0xFF7D6754);

/// رسم بسيط للشيخ مكان الفيديو. [unit] نصف عرض الكتفين تقريباً.
void _drawSheikh(Canvas canvas, Offset center, double unit) {
  final k = unit / 62;
  canvas
    ..save()
    ..translate(center.dx, center.dy)
    ..scale(k);
  Paint fill(int c) => Paint()..color = Color(c);
  canvas
    ..drawPath(
      Path()
        ..moveTo(-62, 400)
        ..lineTo(-62, 120)
        ..quadraticBezierTo(-60, 30, 0, 28)
        ..quadraticBezierTo(60, 30, 62, 120)
        ..lineTo(62, 400)
        ..close(),
      fill(0xFFE9E4D8),
    )
    ..drawCircle(const Offset(0, -4), 27, fill(0xFFC79A74))
    ..drawPath(
      Path()
        ..moveTo(-25, 6)
        ..quadraticBezierTo(0, 22, 25, 6)
        ..quadraticBezierTo(20, 40, 0, 42)
        ..quadraticBezierTo(-20, 40, -25, 6)
        ..close(),
      fill(0xFF4A3A30),
    )
    ..drawPath(
      Path()
        ..moveTo(-31, -6)
        ..quadraticBezierTo(-32, -40, 0, -40)
        ..quadraticBezierTo(32, -40, 31, -6)
        ..lineTo(40, 34)
        ..lineTo(25, 30)
        ..lineTo(25, -8)
        ..quadraticBezierTo(0, -22, -25, -8)
        ..lineTo(-25, 30)
        ..lineTo(-40, 34)
        ..close(),
      fill(0xFFFFFFFF),
    )
    ..restore();
}

/// الشيخ على جانب الصورة، بالعرض والاندماج اللذين يبدأ بهما المحرر.
class _SidePainter extends CustomPainter {
  const _SidePainter(this.layout);
  final SideLayout layout;

  @override
  void paint(Canvas canvas, Size size) {
    final b = layout.shape.box;
    final r = Rect.fromLTRB(
      b.left * size.width,
      0,
      b.right * size.width,
      size.height,
    );
    final onRight = layout.side == VideoSide.right;
    canvas
      ..saveLayer(r, Paint())
      ..clipRect(r)
      ..drawRect(r, Paint()..color = _room);
    final unit = math.min(r.width * 0.36, size.height * 0.3);
    _drawSheikh(
      canvas,
      Offset(r.center.dx + (onRight ? 1 : -1) * r.width * 0.1, r.height * 0.45),
      unit,
    );
    canvas
      ..drawRect(
        r,
        Paint()
          ..blendMode = BlendMode.dstIn
          ..shader = ui.Gradient.linear(
            onRight ? r.centerLeft : r.centerRight,
            onRight ? r.centerRight : r.centerLeft,
            const [Color(0x00000000), Color(0xFF000000)],
            [0, layout.softness],
          ),
      )
      ..restore();
  }

  @override
  bool shouldRepaint(_SidePainter old) => old.layout.side != layout.side;
}

/// صورة درس توضيحية، بإطار أو دونه.
class _SamplePainter extends CustomPainter {
  const _SamplePainter({required this.framed});
  final bool framed;

  static const _gold = Color(0xFFD9B45B);

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height;
    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = ui.Gradient.linear(Offset.zero, Offset(w, h), const [
          Color(0xFF10443F),
          Color(0xFF0A2A2C),
        ]),
    );
    // سطران مكان العنوان.
    void line(double y, double width, double height, Color c) =>
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(
              center: Offset(w * 0.28, h * y),
              width: w * width,
              height: h * height,
            ),
            Radius.circular(h * height / 2),
          ),
          Paint()..color = c,
        );
    line(0.42, 0.38, 0.09, const Color(0xFFF3E3B8));
    line(0.58, 0.22, 0.05, const Color(0x99CFD8D2));

    if (!framed) {
      const _SidePainter(SideLayout(VideoSide.right)).paint(canvas, size);
      return;
    }
    final c = Offset(w * 0.73, h * 0.5), r = h * 0.35;
    canvas
      ..save()
      ..clipPath(Path()..addOval(Rect.fromCircle(center: c, radius: r)))
      ..drawCircle(c, r, Paint()..color = _room);
    _drawSheikh(canvas, c.translate(0, -r * 0.1), r * 0.8);
    canvas
      ..restore()
      ..drawCircle(
        c,
        r + h * 0.03,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = h * 0.04
          ..color = _gold,
      );
  }

  @override
  bool shouldRepaint(_SamplePainter old) => old.framed != framed;
}
