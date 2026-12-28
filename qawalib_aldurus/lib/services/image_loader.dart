import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../core/magic_select.dart';

/// أكبر ضلع للقالب. فوق هذا الحد لا تشغّل أغلب الهواتف فيديو H.264.
const maxTemplateSide = 3840;

/// أكبر ضلع لصورة المعاينة والتحليل.
const previewSide = 1080;

class ImportedImage {
  const ImportedImage(this.path, this.width, this.height);
  final String path;
  final int width;
  final int height;
}

/// صورة جاهزة للرسم، مع بكسلاتها الخام للحساب.
class LoadedImage {
  const LoadedImage(this.image, this.pixels);
  final ui.Image image;
  final PixelImage pixels;
}

/// يقرأ الصورة المختارة (مع مراعاة اتجاه الكاميرا)، ويضبط مقاسها ليكون زوجياً
/// ولا يتجاوز [maxTemplateSide]، ثم يحفظها PNG في مجلد مؤقت.
Future<ImportedImage> importTemplateImage(String source) async {
  var image = await _decode(source, maxTemplateSide);
  final w = math.max(2, image.width ~/ 2 * 2);
  final h = math.max(2, image.height ~/ 2 * 2);
  if (w != image.width || h != image.height) {
    final resized = await _resize(image, w, h);
    image.dispose();
    image = resized;
  }
  final png = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  if (png == null) throw StateError('png encoding failed');
  final dir = Directory(p.join((await getTemporaryDirectory()).path, 'import'));
  await dir.create(recursive: true);
  final path = p.join(
    dir.path,
    'tpl_${DateTime.now().microsecondsSinceEpoch}.png',
  );
  await File(path).writeAsBytes(png.buffer.asUint8List(), flush: true);
  return ImportedImage(path, w, h);
}

Future<LoadedImage> loadImage(String path, {required int maxSide}) async {
  final image = await _decode(path, maxSide);
  final data = await image.toByteData(
    format: ui.ImageByteFormat.rawStraightRgba,
  );
  if (data == null) throw StateError('cannot read pixels');
  return LoadedImage(
    image,
    PixelImage(data.buffer.asUint8List(), image.width, image.height),
  );
}

/// يحوّل بكسلات RGBA (مضروبة في الشفافية) إلى صورة للرسم.
Future<ui.Image> imageFromPremultiplied(Uint8List rgba, int w, int h) {
  final c = Completer<ui.Image>();
  ui.decodeImageFromPixels(rgba, w, h, ui.PixelFormat.rgba8888, c.complete);
  return c.future;
}

Future<ui.Image> _decode(String path, int maxSide) async {
  final buffer = await ui.ImmutableBuffer.fromFilePath(path);
  final codec = await ui.instantiateImageCodecWithSize(
    buffer,
    getTargetSize: (w, h) {
      final k = maxSide / math.max(w, h);
      if (k >= 1) return ui.TargetImageSize(width: w, height: h);
      return ui.TargetImageSize(
        width: math.max(1, (w * k).round()),
        height: math.max(1, (h * k).round()),
      );
    },
  );
  final frame = await codec.getNextFrame();
  codec.dispose();
  return frame.image;
}

Future<ui.Image> _resize(ui.Image src, int w, int h) async {
  final recorder = ui.PictureRecorder();
  ui.Canvas(recorder).drawImageRect(
    src,
    ui.Rect.fromLTWH(0, 0, src.width.toDouble(), src.height.toDouble()),
    ui.Rect.fromLTWH(0, 0, w.toDouble(), h.toDouble()),
    ui.Paint()..filterQuality = ui.FilterQuality.medium,
  );
  final picture = recorder.endRecording();
  final out = await picture.toImage(w, h);
  picture.dispose();
  return out;
}
