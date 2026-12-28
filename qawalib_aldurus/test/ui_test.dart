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
import 'package:qawalib_aldurus/models/montage.dart';
import 'package:qawalib_aldurus/models/shape_spec.dart';
import 'package:qawalib_aldurus/models/side_layout.dart';
import 'package:qawalib_aldurus/models/video_framing.dart';
import 'package:qawalib_aldurus/screens/editor_screen.dart';
import 'package:qawalib_aldurus/screens/home_screen.dart';
import 'package:qawalib_aldurus/screens/shape_editor_screen.dart';
import 'package:qawalib_aldurus/services/image_loader.dart';
import 'package:qawalib_aldurus/services/media_tools.dart';
import 'package:qawalib_aldurus/services/template_store.dart';
import 'package:qawalib_aldurus/services/timeline_player.dart';
import 'package:qawalib_aldurus/widgets/composite_preview.dart';
import 'package:qawalib_aldurus/widgets/effects_panel.dart';
import 'package:qawalib_aldurus/widgets/timeline_view.dart';
import 'package:video_player/video_player.dart';
import 'package:video_player_platform_interface/video_player_platform_interface.dart';

const shot = Key('shot');

/// يسجّل الأوامر، ويعطي كل مشغّل رقماً ليُعرف الفيديو من الصوت.
class FakeVideo extends VideoPlayerPlatform {
  Duration duration = const Duration(minutes: 3, seconds: 7);
  final log = <String>[];
  final volumes = <int, double>{};
  final speeds = <int, double>{};

  /// مدة المشغّل الثاني (الصوت) إن اختلفت.
  Duration? soundDuration;
  int _next = 0;

  @override
  Future<void> init() async {}
  @override
  Future<void> dispose(int playerId) async {}
  @override
  Future<int?> createWithOptions(VideoCreationOptions options) async => ++_next;
  @override
  Stream<VideoEvent> videoEventsFor(int playerId) => Stream.value(
    VideoEvent(
      eventType: VideoEventType.initialized,
      duration: playerId > 1 ? soundDuration ?? duration : duration,
      size: const Size(1280, 720),
    ),
  );
  @override
  Future<void> setLooping(int playerId, bool looping) async {}
  @override
  Future<void> play(int playerId) async => log.add('play $playerId');
  @override
  Future<void> pause(int playerId) async => log.add('pause $playerId');
  @override
  Future<void> setMixWithOthers(bool mixWithOthers) async {}
  @override
  Future<void> setVolume(int playerId, double volume) async =>
      volumes[playerId] = volume;
  @override
  Future<void> setPlaybackSpeed(int playerId, double speed) async =>
      speeds[playerId] = speed;
  @override
  Future<void> seekTo(int playerId, Duration position) async =>
      log.add('seek $playerId ${position.inMilliseconds}');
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

class FakeTools implements MediaTools {
  int? sound = 300000;

  Future<ui.Image> _draw(int w, int h, void Function(Canvas) f) {
    final r = ui.PictureRecorder();
    f(Canvas(r));
    return r.endRecording().toImage(w, h);
  }

  @override
  Future<int?> soundDuration(String path) async => sound;
  @override
  Future<ui.Image?> thumbnail(String path, int atMs) =>
      _draw(170, 96, (c) => _Frame().paint(c, const Size(170, 96)));
  @override
  Future<ui.Image?> waveform(String path) => _draw(2000, 80, (c) {
    for (var x = 0; x < 2000; x += 4) {
      final h = 10 + 60.0 * ((x * 7919) % 97) / 97;
      c.drawRect(
        Rect.fromLTWH(x * 1.0, 40 - h / 2, 2, h),
        Paint()..color = Colors.white,
      );
    }
  });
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
  late FakeVideo fake;
  final shots = Platform.environment['SHOTS_OUT'];

  setUpAll(() async {
    dir = Directory.systemTemp.createTempSync('ui');
    mediaTools = FakeTools();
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
  setUp(() => VideoPlayerPlatform.instance = fake = FakeVideo());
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

  Future<void> tool(WidgetTester t, String name) async {
    final f = find.text(name);
    final bar = find.descendant(
      of: find.byType(ListView),
      matching: find.byType(Scrollable),
    );
    t.state<ScrollableState>(bar).position.jumpTo(0);
    await t.pump();
    await t.scrollUntilVisible(f, 60, scrollable: bar);
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(f);
    await settle(t, 2);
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

    await t.tap(find.text('إضافة فيديو الشيخ'));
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

    final before = t.getRect(find.byType(CompositePreview));
    await tool(t, 'الحواف');
    expect(t.getRect(find.byType(CompositePreview)), before);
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

    await t.tap(find.byTooltip('تم'));
    await settle(t, 1);
    await tool(t, 'الألوان');
    expect(find.text('سيبيا'), findsOneWidget);
    expect(t.takeException(), isNull);
    await capture(t, '6_editor_colors');

    // زر الرجوع يغلق اللوحة أولاً ولا يخرج من المحرر.
    await t.binding.handlePopRoute();
    await settle(t, 1);
    expect(find.text('سيبيا'), findsNothing);
    await tool(t, 'قص الإطار');
    await settle(t, 2);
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

    await t.tap(find.text('لمسة'));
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

  testWidgets('صورة بنافذة خضراء: تحديد تلقائي ثم الفيديو تحت الصورة', (
    t,
  ) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final path = '${dir.path}/green.png';
    await t.runAsync(() async {
      final r = ui.PictureRecorder();
      Canvas(r)
        ..drawColor(const Color(0xFF7A2E1D), BlendMode.src)
        ..drawRRect(
          RRect.fromLTRBR(100, 80, 540, 380, const Radius.circular(40)),
          Paint()..color = const Color(0xFF00D42A),
        )
        ..drawCircle(const Offset(320, 230), 30, Paint()..color = Colors.white);
      final img = await r.endRecording().toImage(640, 480);
      final png = await img.toByteData(format: ui.ImageByteFormat.png);
      File(path).writeAsBytesSync(png!.buffer.asUint8List());
    });
    final tpl = LessonTemplate(
      id: '',
      name: 'قالب جديد',
      imagePath: path,
      width: 640,
      height: 480,
      updatedAt: DateTime(2026),
    );
    await t.pumpWidget(app(EditorScreen(template: tpl, isNew: true)));
    await settle(t);
    await capture(t, '25_question');
    await t.tap(find.text('نعم، فيها إطار'));
    await settle(t, 12);
    // الرجوع من التحديد يعيد السؤال.
    await t.tap(find.byType(BackButton).last);
    await settle(t, 5);
    await t.tap(find.text('نعم، فيها إطار'));
    await settle(t, 12);
    expect(find.text('تحديد الفراغ'), findsOneWidget);
    expect(find.textContaining('المربعات هي المنطقة الشفافة'), findsOneWidget);
    await capture(t, '10_chroma');
    await t.tap(find.widgetWithText(FilledButton, 'تم'));
    await settle(t, 4);
    await t.tap(find.text('إضافة فيديو الشيخ'));
    await settle(t);

    final preview = t.getRect(
      find.descendant(
        of: find.byType(CompositePreview),
        matching: find.byType(AspectRatio),
      ),
    );
    final img = await capture(t, '11_chroma_video');
    final data = (await t.runAsync(() => img.toByteData()))!;
    List<int> at(double x, double y) {
      final p = preview.topLeft + Offset(x, y) * (preview.width / 640);
      final i = ((p.dy * 2).round() * img.width + (p.dx * 2).round()) * 4;
      return [for (var c = 0; c < 3; c++) data.getUint8(i + c)];
    }

    expect(at(200, 200), [32, 64, 192]);
    expect(at(320, 230), [255, 255, 255]); // الدائرة فوق الفيديو
    expect(at(50, 240), [122, 46, 29]);

    final g = await t.startGesture(preview.center);
    await g.moveBy(const Offset(40, 20));
    await g.moveBy(const Offset(20, 0));
    await t.pump();
    await capture(t, '12_moving');
    await g.up();
    await t.pumpWidget(const SizedBox());
    await settle(t, 1);
  });

  testWidgets('صورة بلا إطار: السؤال ثم الجهة ثم المحرر جاهز', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final base = await template(t, 'plain');
    final tall = '${dir.path}/tall.png';
    await t.runAsync(
      () => writeTemplate(tall, const Color(0xFF14B43C), w: 270),
    );
    for (final (image, w, side) in [
      (base.imagePath, 640, VideoSide.left),
      (tall, 270, VideoSide.right),
    ]) {
      final tpl = LessonTemplate(
        id: '',
        name: 'قالب جديد',
        imagePath: image,
        width: w,
        height: 480,
        updatedAt: DateTime(2026),
      );
      await t.pumpWidget(
        app(EditorScreen(key: ValueKey(w), template: tpl, isNew: true)),
      );
      await settle(t);
      expect(find.text('هل في الصورة إطار للشيخ؟'), findsOneWidget);
      await t.tap(find.text('لا، ليس فيها إطار'));
      await settle(t, 5);
      expect(find.text('يمين الصورة ✓'), findsOneWidget);
      if (side == VideoSide.left) {
        // الرجوع خطوة واحدة إلى السؤال.
        await t.tap(find.byType(BackButton).last);
        await settle(t, 5);
        await t.tap(find.text('لا، ليس فيها إطار'));
        await settle(t, 5);
        await t.tap(find.text('يسار الصورة'));
        await t.pump();
      }
      await capture(t, '26_side_$w');
      await t.tap(find.text('التالي'));
      await settle(t, 3);
      final c = t
          .widget<CompositePreview>(find.byType(CompositePreview))
          .controller;
      expect(c.side?.side, side);
      await t.tap(find.text('إضافة فيديو الشيخ'));
      await settle(t);
      await capture(t, '27_side_editor_$w');
      expect(t.takeException(), isNull);
      await t.pumpWidget(const SizedBox());
      await settle(t, 1);
    }
  });

  testWidgets('الرجوع من السؤال يلغي الصورة الجديدة، وشاشة صغيرة بخط كبير', (
    t,
  ) async {
    t.view
      ..physicalSize = const Size(320, 568)
      ..devicePixelRatio = 1;
    t.platformDispatcher.textScaleFactorTestValue = 1.6;
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    final saved = await template(t, 'back');
    await t.pumpWidget(
      app(
        Builder(
          builder: (context) => TextButton(
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute<void>(
                builder: (_) => EditorScreen(template: saved, isNew: true),
              ),
            ),
            child: const Text('افتح'),
          ),
        ),
      ),
    );
    await t.tap(find.text('افتح'));
    await settle(t);
    await t.ensureVisible(find.text('لا، ليس فيها إطار'));
    await t.pump();
    await t.tap(find.text('لا، ليس فيها إطار'));
    await settle(t, 5);
    expect(find.text('التالي'), findsOneWidget);
    await t.tap(find.byType(BackButton).last);
    await settle(t, 5);
    await t.tap(find.byType(BackButton).last);
    await settle(t, 5);
    expect(find.text('افتح'), findsOneWidget);
    expect(find.byType(EditorScreen), findsNothing);
    expect(t.takeException(), isNull);
  });

  testWidgets('جانبي: يمين ثم يسار ثم الرجوع إلى الفراغ السابق', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final tpl = await template(t, 'd');
    await t.pumpWidget(app(EditorScreen(template: tpl)));
    await settle(t);
    await t.tap(find.text('إضافة فيديو الشيخ'));
    await settle(t);
    final c = t
        .widget<CompositePreview>(find.byType(CompositePreview))
        .controller;
    final before = c.template.toJson('x');

    await tool(t, 'جانبي');
    await t.tap(find.text('يمين'));
    await settle(t);
    expect(c.template.shape.box.right, 1);
    expect(c.template.effects.fadeSide, FadeSide.left);
    await capture(t, '19_side_right');
    final slider = find.descendant(
      of: find.widgetWithText(EffectSlider, 'عرض الفيديو'),
      matching: find.byType(Slider),
    );
    t.widget<Slider>(slider).onChanged!(0.6);
    await settle(t, 1);
    await t.tap(find.text('يسار'));
    await settle(t);
    expect(c.template.shape.box, const Rect.fromLTRB(0, 0, 0.6, 1));
    await capture(t, '20_side_left');
    await t.tap(find.text('بدون'));
    await settle(t);
    expect(c.template.toJson('x'), before);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await settle(t, 1);
  });

  testWidgets('صوت بديل أطول من الفيديو: كتم وتكرار وإبطاء وقص', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final tpl = await template(t, 'c');
    await t.pumpWidget(app(EditorScreen(template: tpl)));
    await settle(t);
    await t.tap(find.text('إضافة فيديو الشيخ'));
    await settle(t);
    await capture(t, '13_timeline');

    await tool(t, 'الصوت');
    await settle(t, 1);
    await capture(t, '14_sound_empty');
    await t.tap(find.text('صوت من فيديو آخر'));
    await settle(t);
    expect(fake.volumes, {1: 0.0, 2: 1.0});
    expect(find.textContaining('/ 5:00'), findsOneWidget);
    await capture(t, '15_sound');
    await t.tap(find.byTooltip('تم'));
    await settle(t, 1);
    await capture(t, '16_timeline_sound');

    await tool(t, 'المدة');
    await settle(t, 1);
    expect(
      find.text('المدة النهائية 5:00، ويتكرر المقطع 1.6 مرة'),
      findsOneWidget,
    );
    await capture(t, '17_length');
    await t.tap(find.text('إبطاء'));
    await settle(t, 1);
    expect(fake.speeds[1], closeTo(187 / 300, 1e-6));
    await t.tap(find.text('مدة محددة'));
    await settle(t, 1);
    await t.tap(find.text('1:00'));
    await settle(t, 1);
    await t.enterText(find.byType(TextField).at(1), '٢');
    await t.pump();
    await t.tap(find.widgetWithText(FilledButton, 'تم'));
    await settle(t, 1);
    expect(find.textContaining('/ 2:00'), findsOneWidget);
    await t.tap(find.text('طول المقطع'));
    await settle(t, 1);
    await t.tap(find.byTooltip('تم'));
    await settle(t, 1);

    // قص البداية بسحب طرف المقطع.
    await t.tap(find.byTooltip('إيقاف'));
    await settle(t, 1);
    await t.tap(find.byTooltip('إلى البداية'));
    await settle(t, 1);
    final line = t.getRect(find.byType(TimelineView));
    await t.timedDragFrom(
      Offset(line.center.dx - 6, line.top + 80),
      const Offset(80, 0),
      const Duration(milliseconds: 300),
    );
    await settle(t, 1);
    final view = t.widget<TimelineView>(find.byType(TimelineView));
    final start = view.player.plan.pieces.first.start;
    final k = line.width * 1.2 / 187000;
    expect(start, closeTo(80 / k, 25 / k));
    expect(view.player.plan.totalMs, 187000 - start);
    await capture(t, '18_trimmed');

    // السحب في غير الطرفين ينتقل في الزمن.
    await t.timedDragFrom(
      Offset(line.center.dx + 60, line.top + 35),
      const Offset(-60, 0),
      const Duration(milliseconds: 300),
    );
    await settle(t, 1);
    expect(view.player.position, greaterThan(10000));
    expect(view.player.plan.pieces.first.start, start);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await settle(t, 1);
  });

  testWidgets('قص مرن: تقسيم وحذف من الوسط وتراجع، للفيديو والصوت', (t) async {
    phone(t);
    ImagePickerPlatform.instance = FakePicker('');
    final tpl = await template(t, 'e');
    await t.pumpWidget(app(EditorScreen(template: tpl)));
    await settle(t);
    await t.tap(find.text('إضافة فيديو الشيخ'));
    await settle(t);
    await tool(t, 'الصوت');
    await t.tap(find.text('صوت من فيديو آخر'));
    await settle(t);
    await t.tap(find.byTooltip('تم'));
    await settle(t, 1);
    await t.tap(find.byTooltip('إيقاف'));
    await settle(t, 1);
    final view = t.widget<TimelineView>(find.byType(TimelineView));
    final c = view.controller, p = view.player;
    List<Piece> video() => c.piecesOf(sound: false);

    await p.seek(60000);
    await tool(t, 'القص');
    await settle(t, 1);
    expect(c.selected, (sound: false, index: 0));
    await t.tap(find.text('تقسيم'));
    await settle(t, 1);
    await p.seek(90000);
    await t.tap(find.text('تقسيم'));
    await settle(t, 1);
    expect(video().length, 3);
    // لمس الجزء الأوسط يحدده.
    await p.seek(75000);
    await t.pump();
    final line = t.getRect(find.byType(TimelineView));
    await t.tapAt(Offset(line.center.dx + 3, line.top + 80));
    await settle(t, 1);
    expect(c.selected, (sound: false, index: 1));
    await capture(t, '21_split');
    await t.tap(find.text('حذف'));
    await settle(t, 1);
    expect(video(), const [Piece(0, 60000), Piece(90000, 187000)]);
    expect(p.position, 60000);
    expect(fake.log, contains('seek 1 90000'));
    await capture(t, '22_deleted');
    await t.tap(find.byTooltip('تراجع'));
    await settle(t, 1);
    expect(video().length, 3);
    await t.tap(find.byTooltip('إعادة'));
    await settle(t, 1);
    expect(video().length, 2);

    // الصوت: قص ما قبل المؤشر ثم نقله بالضغط المطوّل.
    await p.seek(20000);
    await t.pump();
    final onSound = Offset(line.center.dx + 20, line.top + 130);
    await t.tapAt(onSound);
    await settle(t, 1);
    expect(c.selected, (sound: true, index: 0));
    await t.tap(find.text('حذف ما قبله'));
    await settle(t, 1);
    expect(c.montage.sound!.parts, const [Piece(20000, 300000)]);
    await capture(t, '23_sound_cut');
    final g = await t.startGesture(onSound);
    await t.pump(const Duration(milliseconds: 700));
    await g.moveBy(const Offset(50, 0));
    await t.pump();
    await g.up();
    await settle(t, 1);
    expect(c.montage.sound!.delayMs, greaterThan(5000));
    expect(p.plan.totalMs, 280000 + c.montage.sound!.delayMs);
    await capture(t, '24_sound_moved');
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
    await settle(t, 1);
  });

  testWidgets('المعاينة تقفز فوق المحذوف وتبدأ الصوت المتأخر في وقته', (
    t,
  ) async {
    fake
      ..duration = const Duration(seconds: 3)
      ..soundDuration = const Duration(seconds: 3);
    await t.runAsync(() async {
      VideoPlayerController open(String n) =>
          VideoPlayerController.file(File(n));
      final video = open('/v.mp4'), sound = open('/s.m4a');
      await video.initialize();
      await sound.initialize();
      final p = TimelinePlayer(
        video,
        const Montage(
          pieces: [Piece(0, 500), Piece(2000, 3000)],
          sound: SoundTrack(
            path: '/s',
            name: 's',
            durationMs: 3000,
            pieces: [Piece(100, 400), Piece(1500, 3000)],
            delayMs: 300,
          ),
        ),
      );
      await p.setSound(sound);
      fake.log.clear();
      await p.play();
      await Future<void>.delayed(const Duration(milliseconds: 150));
      expect(fake.log, isNot(contains('play 2')));
      await Future<void>.delayed(const Duration(milliseconds: 750));
      await p.pause();
      expect(fake.log.where((l) => l == 'seek 1 2000').length, 1);
      expect(fake.log, contains('play 2'));
      final jumps = fake.log.where((l) => l.startsWith('seek 2 15'));
      expect(jumps.length, 1);
      p.dispose();
    });
  });

  testWidgets('المعاينة تعيد المقطع مع كل تكرار ولا تقطع الصوت', (t) async {
    fake
      ..duration = const Duration(milliseconds: 600)
      ..soundDuration = const Duration(seconds: 2);
    await t.runAsync(() async {
      VideoPlayerController open(String n) =>
          VideoPlayerController.file(File(n));
      final video = open('/v.mp4'), sound = open('/s.m4a');
      await video.initialize();
      await sound.initialize();
      final p = TimelinePlayer(
        video,
        const Montage(
          muted: true,
          length: LengthMode.sound,
          sound: SoundTrack(path: '/s', name: 's', durationMs: 2000),
        ),
      );
      await p.setSound(sound);
      fake.log.clear();
      await p.play();
      await Future<void>.delayed(const Duration(milliseconds: 1500));
      expect(p.position, inInclusiveRange(1350, 1750));
      expect(fake.log.where((l) => l == 'seek 1 0').length, 3);
      expect(fake.log.where((l) => l.startsWith('seek 2')).length, 1);
      await p.pause();
      await p.seek(1300);
      expect(fake.log, contains('seek 1 100'));
      expect(fake.log.last, 'seek 2 1300');
      p.dispose();
    });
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
