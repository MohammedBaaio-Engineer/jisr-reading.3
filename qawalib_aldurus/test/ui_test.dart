// يشغّل الشاشات الحقيقية بفيديو ومعرض وهميين. إن وُجد المتغير SHOTS_OUT تُحفظ
// لقطات للشاشات فيه.
import 'dart:async';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker_platform_interface/image_picker_platform_interface.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qawalib_aldurus/app.dart';
import 'package:qawalib_aldurus/models/effects.dart';
import 'package:qawalib_aldurus/models/lesson_template.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
import 'package:qawalib_aldurus/models/video_framing.dart';
import 'package:qawalib_aldurus/screens/editor_screen.dart';
import 'package:qawalib_aldurus/screens/home_screen.dart';
import 'package:qawalib_aldurus/screens/shape_editor_screen.dart';
import 'package:qawalib_aldurus/services/image_loader.dart';
import 'package:qawalib_aldurus/services/template_store.dart';
import 'package:qawalib_aldurus/widgets/composite_preview.dart';
import 'package:qawalib_aldurus/widgets/effects_panel.dart';
import 'package:video_player_platform_interface/video_player_platform_interface.dart';

const shot = Key('shot');

class FakeVideo extends VideoPlayerPlatform {
  @override
  Future<void> init() async {}
  @override
  Future<void> dispose(int playerId) async {}
  @override
  Future<int?> createWithOptions(VideoCreationOptions options) async => 1;
  @override
  Stream<VideoEvent> videoEventsFor(int playerId) => Stream.value(
    VideoEvent(
      eventType: VideoEventType.initialized,
      duration: const Duration(minutes: 3, seconds: 7),
      size: const Size(1280, 720),
    ),
  );
  @override
  Future<void> setLooping(int playerId, bool looping) async {}
  @override
  Future<void> play(int playerId) async {}
  @override
  Future<void> pause(int playerId) async {}
  @override
  Future<void> setVolume(int playerId, double volume) async {}
  @override
  Future<void> setPlaybackSpeed(int playerId, double speed) async {}
  @override
  Future<void> seekTo(int playerId, Duration position) async {}
  @override
  Future<void> setPreventsDisplaySleepDuringVideoPlayback(
    int playerId,
    bool prevents,
  ) async {}
  @override
  Future<Duration> getPosition(int playerId) async => Duration.zero;
  @override
  Widget buildViewWithOptions(VideoViewOptions options) =>
      CustomPaint(painter: _Frame(), size: Size.infinite);
}

/// نصف أزرق ونصف أحمر، وشريط ترجمة أبيض في الربع الأسفل.
class _Frame extends CustomPainter {
  @override
  void paint(Canvas canvas, Size s) => canvas
    ..drawRect(Offset.zero & s, Paint()..color = const Color(0xFF2040C0))
    ..drawRect(
      Rect.fromLTWH(s.width / 2, 0, s.width / 2, s.height),
      Paint()..color = const Color(0xFFC03020),
    )
    ..drawRect(
      Rect.fromLTWH(0, s.height * .75, s.width, s.height * .25),
      Paint()..color = Colors.white,
    );

  @override
  bool shouldRepaint(_Frame old) => false;
}

class FakePicker extends ImagePickerPlatform {
  FakePicker(this.image);
  final String image;
  @override
  Future<LostDataResponse> getLostData() async => LostDataResponse.empty();
  @override
  Future<XFile?> getImageFromSource({
    required ImageSource source,
    ImagePickerOptions options = const ImagePickerOptions(),
  }) async => XFile(image);
  @override
  Future<XFile?> getVideo({
    required ImageSource source,
    CameraDevice preferredCameraDevice = CameraDevice.rear,
    Duration? maxDuration,
  }) async => XFile('/fake/video.mp4');
}

/// قالب 640×480 بإطار ذهبي ودائرة داكنة وشعار ملوّن.
Future<void> writeTemplate(String path, Color logo, {int w = 640}) async {
  final r = ui.PictureRecorder();
  Canvas(r)
    ..drawColor(const Color(0xFFD4AA46), BlendMode.src)
    ..drawCircle(
      Offset(w / 2, 220),
      150,
      Paint()..color = const Color(0xFF181818),
    )
    ..drawRect(Rect.fromLTWH(w / 2 - 60, 400, 120, 50), Paint()..color = logo);
  final img = await r.endRecording().toImage(w, 480);
  final png = await img.toByteData(format: ui.ImageByteFormat.png);
  await File(path).writeAsBytes(png!.buffer.asUint8List());
}

void main() {
  late Directory dir;
  final shots = Platform.environment['SHOTS_OUT'];

  setUpAll(() async {
    dir = Directory.systemTemp.createTempSync('ui');
    VideoPlayerPlatform.instance = FakeVideo();
    if (shots == null) return;
    Directory(shots).createSync(recursive: true);
    Future<void> font(String family, String path) => (FontLoader(
      family,
    )..addFont(File(path).readAsBytes().then(ByteData.sublistView))).load();
    await font('Roboto', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');
    final icons = File(Platform.resolvedExecutable).parent.parent.parent.uri
        .resolve('material_fonts/MaterialIcons-Regular.otf')
        .toFilePath();
    if (File(icons).existsSync()) await font('MaterialIcons', icons);
  });
  tearDownAll(() => dir.deleteSync(recursive: true));

  void phone(WidgetTester t) {
    t.view
      ..physicalSize = const Size(1080, 2280)
      ..devicePixelRatio = 2.625;
    addTearDown(t.view.reset);
  }

  /// يترك المجال للعمل الحقيقي (قراءة ملفات، isolates) ثم يعيد الرسم.
  Future<void> settle(WidgetTester t, [int rounds = 6]) async {
    for (var i = 0; i < rounds; i++) {
      await t.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 60)),
      );
      await t.pump(const Duration(milliseconds: 400));
    }
  }

  Future<ui.Image> capture(WidgetTester t, [String? name]) async {
    final box = t.renderObject<RenderRepaintBoundary>(find.byKey(shot));
    return (await t.runAsync(() async {
      final img = await box.toImage(pixelRatio: 2);
      if (shots != null && name != null) {
        final png = await img.toByteData(format: ui.ImageByteFormat.png);
        File('$shots/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
      }
      return img;
    }))!;
  }

  Widget app(Widget home) => RepaintBoundary(
    key: shot,
    child: LessonsApp(home: home),
  );

  Future<LessonTemplate> template(WidgetTester t, String name) async =>
      (await t.runAsync(() async {
        final path = '${dir.path}/$name.png';
        await writeTemplate(path, const Color(0xFF14B43C));
        return LessonTemplate(
          id: '',
          name: 'درس الفجر',
          imagePath: path,
          width: 640,
          height: 480,
          updatedAt: DateTime(2026),
          shape: const ShapeSpec(
            kind: ShapeKind.ellipse,
            box: Rect.fromLTRB(170 / 640, 70 / 480, 470 / 640, 370 / 480),
          ),
          framing: const VideoFraming(crop: Rect.fromLTRB(0, 0, 1, 0.75)),
        );
      }))!;

  testWidgets('الشاشة الرئيسية عربية ومن اليمين لليسار', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    await t.pumpWidget(app(const HomeScreen()));
    await settle(t, 1);
    expect(find.text('لا توجد قوالب بعد'), findsOneWidget);
    expect(
      Directionality.of(t.element(find.text('قالب جديد'))),
      TextDirection.rtl,
    );
    await capture(t, '1_home');
  });

  testWidgets('المحرر: فيديو داخل الفراغ، ومؤثرات، وتكبير بإصبعين', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final tpl = await template(t, 'a');
    await t.pumpWidget(app(EditorScreen(template: tpl)));
    await settle(t);
    await capture(t, '2_editor_empty');

    await t.tap(find.text('اختيار فيديو الشيخ'));
    await settle(t);
    expect(find.text('0:00 / 3:07'), findsOneWidget);

    final area = t.getRect(find.byType(CustomPaint).hitTestable().first);
    final preview = t.getRect(
      find.descendant(
        of: find.byType(CompositePreview),
        matching: find.byType(AspectRatio),
      ),
    );
    expect(area, isNotNull);
    Offset at(double x, double y) =>
        preview.topLeft + Offset(x, y) * (preview.width / 640);

    Future<List<int>> pixel(Offset p, [String? name]) async {
      final img = await capture(t, name);
      final data = await t.runAsync(() => img.toByteData());
      final i = ((p.dy * 2).round() * img.width + (p.dx * 2).round()) * 4;
      return [for (var c = 0; c < 3; c++) data!.getUint8(i + c)];
    }

    void near(List<int> got, List<int> want) {
      for (var c = 0; c < 3; c++) {
        expect(got[c], closeTo(want[c], 8), reason: '$got ≠ $want');
      }
    }

    near(await pixel(at(240, 220), '3_editor_video'), [32, 64, 192]);
    near(await pixel(at(400, 220)), [192, 48, 32]);
    near(
      await pixel(at(320, 355)),
      await pixel(at(320, 100)),
    ); // الترجمة مقصوصة
    near(await pixel(at(185, 85)), [212, 170, 70]); // خارج الدائرة

    // سحب بإصبع: يتحرك الحد بين اللونين.
    await t.dragFrom(at(300, 220), Offset(60 * preview.width / 640, 0));
    await settle(t, 2);
    near(await pixel(at(350, 220)), [32, 64, 192]);

    // تصغير بإصبعين حتى تظهر التعبئة المموّهة.
    final a = await t.startGesture(at(230, 220)),
        b = await t.startGesture(at(410, 220));
    for (var i = 0; i < 8; i++) {
      await a.moveBy(Offset(preview.width * 5 / 640, 0));
      await b.moveBy(Offset(-preview.width * 5 / 640, 0));
      await t.pump();
    }
    await a.up();
    await b.up();
    await settle(t, 2);
    await capture(t, '4_editor_blurfill');

    // أطراف التعبئة لا تبهت: أعلى الدائرة بلون الفيديو لا بلون القالب الداكن.
    near(await pixel(at(290, 76)), [32, 64, 192]);

    await t.tap(find.text('الحواف'));
    await settle(t, 2);
    final slider = find.descendant(
      of: find.widgetWithText(EffectSlider, 'نعومة الحافة'),
      matching: find.byType(Slider),
    );
    final r = t.getRect(slider);
    // في RTL يزيد الشريط نحو اليسار.
    await t.tapAt(Offset(r.left + r.width * 0.3, r.center.dy));
    await t.pump();
    expect(t.widget<Slider>(slider).value, greaterThan(0.5));
    await t.tap(find.text('أسفل'));
    await settle(t);
    await capture(t, '5_editor_edges');

    await t.tap(find.text('الألوان'));
    await settle(t, 2);
    expect(find.text('سيبيا'), findsOneWidget);
    expect(t.takeException(), isNull);
    await capture(t, '6_editor_colors');

    await t.tap(find.text('الفيديو'));
    await settle(t, 2);
    await t.tap(find.text('قص'));
    await settle(t, 3);
    expect(find.text('قص الفيديو'), findsOneWidget);
    await capture(t, '7_crop');
    await t.tap(find.text('تم'));
    await settle(t, 2);

    // الرجوع مع تعديلات غير محفوظة يسأل أولاً.
    await t.binding.handlePopRoute();
    await settle(t, 1);
    expect(find.text('حفظ التغييرات؟'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    await settle(t, 1);
  });

  testWidgets('محرر الشكل: مضلّع بالنقاط، وعدسة، ولمسة تلقائية', (t) async {
    phone(t);
    final tpl = await template(t, 'b');
    final base = (await t.runAsync(
      () => loadImage(tpl.imagePath, maxSide: previewSide),
    ))!;
    ShapeSpec? result;
    await t.pumpWidget(
      app(
        Builder(
          builder: (context) => TextButton(
            onPressed: () async => result = await Navigator.push<ShapeSpec>(
              context,
              MaterialPageRoute(
                builder: (_) => ShapeEditorScreen(
                  base: base,
                  initial: const ShapeSpec.initial(),
                ),
              ),
            ),
            child: const Text('افتح'),
          ),
        ),
      ),
    );
    await t.tap(find.text('افتح'));
    await settle(t, 4);

    var canvas = t.getRect(find.byType(AspectRatio));
    Offset at(double x, double y) =>
        canvas.topLeft + Offset(x * canvas.width, y * canvas.height);

    await t.tap(find.text('مضلّع'));
    await t.pump();
    canvas = t.getRect(find.byType(AspectRatio));
    for (final p in [at(.2, .2), at(.8, .25), at(.7, .8)]) {
      await t.tapAt(p);
      await t.pump();
    }
    final done = find.widgetWithText(FilledButton, 'تم');
    expect(t.widget<FilledButton>(done).enabled, isFalse); // لم يُغلق بعد
    await t.tapAt(at(.2, .2));
    await t.pump();
    expect(t.widget<FilledButton>(done).enabled, isTrue);

    final g = await t.startGesture(at(.7, .8));
    await g.moveBy(const Offset(-40, 10));
    await t.pump();
    await capture(t, '8_magnifier');
    await g.up();
    await t.pump();
    // لا يجوز أن تتحرك الصورة أثناء الرسم مهما تغيّرت الأدوات.
    expect(t.getRect(find.byType(AspectRatio)), canvas);

    await t.tap(find.text('لمسة تلقائية'));
    await t.pump();
    canvas = t.getRect(find.byType(AspectRatio));
    await t.tap(find.text('مسح الكل'));
    await t.pump();
    await t.tapAt(at(.5, .45));
    await settle(t);
    await capture(t, '9_magic');
    await t.tap(done);
    await settle(t, 2);
    expect(result!.kind, ShapeKind.magic);
    final b = result!.bounds;
    expect(b.left, closeTo(170 / 640, 0.01));
    expect(b.bottom, closeTo(370 / 480, 0.01));
  });

  test('الحفظ والتحميل واستبدال الصورة مع بقاء الشكل', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final root = Directory('${dir.path}/store');
    final a = '${dir.path}/s1.png', b = '${dir.path}/s2.png';
    await writeTemplate(a, const Color(0xFF14B43C));
    await writeTemplate(b, const Color(0xFFB41414), w: 800);
    final store = TemplateStore(root: root);
    final saved = await store.save(
      LessonTemplate(
        id: '',
        name: 'قالب',
        imagePath: a,
        width: 640,
        height: 480,
        updatedAt: DateTime(2026),
        effects: const Effects(feather: 0.3),
      ),
    );
    final replaced = await store.save(saved.copyWith(imagePath: b, width: 800));
    expect(replaced.id, saved.id);

    final fresh = TemplateStore(root: root);
    await fresh.load();
    final t = fresh.items.single;
    expect(t.width, 800);
    expect(t.shape.toJson(), saved.shape.toJson());
    expect(t.effects.feather, 0.3);
    expect(File(t.imagePath).readAsBytesSync(), File(b).readAsBytesSync());
    expect(File(saved.imagePath).existsSync(), isFalse); // حُذفت القديمة

    File('${root.path}/bad/template.json')
      ..createSync(recursive: true)
      ..writeAsStringSync('{');
    await fresh.load();
    expect(fresh.items.length, 1);
    await fresh.delete(t);
    expect(Directory('${root.path}/${t.id}').existsSync(), isFalse);
  });
}
