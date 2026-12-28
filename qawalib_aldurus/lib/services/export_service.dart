import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui';

import 'package:ffmpeg_kit_flutter_new/ffmpeg_kit.dart';
import 'package:ffmpeg_kit_flutter_new/ffprobe_kit.dart';
import 'package:ffmpeg_kit_flutter_new/return_code.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_foreground_task/flutter_foreground_task.dart';
import 'package:gal/gal.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../core/chroma.dart';
import '../core/ffmpeg_command.dart';
import '../core/placement.dart';
import '../core/top_layer.dart';
import '../models/lesson_template.dart';
import '../models/montage.dart';
import '../models/shape_spec.dart';
import 'export_task.dart';
import 'image_loader.dart';

enum ExportPhase {
  idle,
  preparing,
  running,
  cancelling,
  done,
  failed,
  cancelled,
}

/// رسالة مفهومة للمستخدم، مع تفاصيل تقنية اختيارية.
class ExportException implements Exception {
  const ExportException(this.message, [this.details = '']);
  final String message;
  final String details;
  @override
  String toString() => message;
}

/// الفيديو المختار كما تراه الواجهة.
class SourceVideo {
  const SourceVideo(this.path, this.size, this.duration);
  final String path;
  final Size size;
  final Duration duration;
}

/// جانب الواجهة من التصدير: يجهّز الملفات، ويشغّل الخدمة، ويتابع حالتها.
class ExportService extends ChangeNotifier {
  ExportPhase phase = ExportPhase.idle;
  int percent = 0;
  String? outputPath;
  bool inGallery = false;
  String error = '';
  String errorDetails = '';

  bool get isBusy =>
      phase == ExportPhase.preparing ||
      phase == ExportPhase.running ||
      phase == ExportPhase.cancelling;

  bool get isFinished =>
      phase == ExportPhase.done ||
      phase == ExportPhase.failed ||
      phase == ExportPhase.cancelled;

  /// تُستدعى مرة عند فتح التطبيق: تلتقط تصديراً ما زال يعمل أو انتهى في غيابنا.
  Future<void> attach() async {
    FlutterForegroundTask.addTaskDataCallback(_onTaskData);
    FlutterForegroundTask.init(
      androidNotificationOptions: AndroidNotificationOptions(
        channelId: 'export_progress',
        channelName: 'تصدير الفيديو',
        channelDescription: 'يظهر أثناء تصدير الدرس في الخلفية',
        onlyAlertOnce: true,
      ),
      iosNotificationOptions: const IOSNotificationOptions(),
      foregroundTaskOptions: ForegroundTaskOptions(
        eventAction: ForegroundTaskEventAction.nothing(),
        allowAutoRestart: false,
      ),
    );
    await _syncFromDisk();
  }

  Future<void> _syncFromDisk() async {
    final files = await ExportFiles.open();
    if (await files.result.exists()) {
      final r =
          jsonDecode(await files.result.readAsString()) as Map<String, dynamic>;
      _apply(r);
    } else if (await FlutterForegroundTask.isRunningService) {
      _set(ExportPhase.running);
    } else if (await files.job.exists()) {
      // أغلق النظام التطبيق في منتصف التصدير: نكمله من جديد.
      final started = await _startService();
      if (started is ServiceRequestFailure) {
        await files.job.delete();
        _fail('توقّف التصدير السابق قبل أن يكتمل. أعد المحاولة.');
      } else if (!isFinished) {
        _set(ExportPhase.running);
      }
    }
  }

  Future<void> start(LessonTemplate t, SourceVideo video, Montage m) async {
    if (isBusy) return;
    percent = 0;
    outputPath = null;
    error = errorDetails = '';
    _set(ExportPhase.preparing);
    var serviceStarted = false;
    try {
      if (await FlutterForegroundTask.isRunningService) {
        throw const ExportException('هناك تصدير آخر يعمل الآن.');
      }
      // رفض أي من الإذنين لا يمنع التصدير: يُحفظ الملف داخل التطبيق.
      if (!await Gal.hasPermission(toAlbum: true)) {
        await Gal.requestPermission(toAlbum: true);
      }
      if (await FlutterForegroundTask.checkNotificationPermission() !=
          NotificationPermission.granted) {
        await FlutterForegroundTask.requestNotificationPermission();
      }

      final files = await ExportFiles.open();
      await _askBattery(files);
      for (final f in [files.result, files.job, files.runs]) {
        if (await f.exists()) await f.delete();
      }
      // قبل التجهيز لا بعده: لو خرج المستخدم الآن لمنع أندرويد بدء الخدمة.
      final started = await _startService();
      if (started case ServiceRequestFailure(error: final e)) {
        throw ExportException('تعذّر تشغيل خدمة التصدير.', '$e');
      }
      serviceStarted = true;
      final outDir = Directory(p.join(files.dir.path, 'out'));
      if (await outDir.exists()) await outDir.delete(recursive: true);
      await outDir.create(recursive: true);
      final output = p.join(outDir.path, '${_fileName(t.name)}.mp4');

      final sound = m.sound;
      if (sound != null && !await File(sound.path).exists()) {
        throw const ExportException('ملف الصوت لم يعد موجوداً. اختره من جديد.');
      }
      final (spec, hasAudio) = await _prepare(t, video, files.topLayer.path);
      final steps = buildExportSteps(
        spec,
        m,
        MontagePlan.of(m, video.duration.inMilliseconds),
        hasAudio: hasAudio,
        clipPath: files.clip.path,
        output: output,
      );
      // أُلغي من الإشعار أثناء التجهيز.
      if (phase != ExportPhase.preparing) return;
      await files.writeJob({
        'steps': [for (final s in steps) s.toJson()],
        'output': output,
      });
      // قد تصل نتيجة الخدمة قبل هذا السطر.
      if (phase == ExportPhase.preparing) _set(ExportPhase.running);
    } catch (e) {
      if (serviceStarted) FlutterForegroundTask.sendDataToTask(abortCommand);
      if (isFinished) return;
      e is ExportException
          ? _fail(e.message, e.details)
          : _fail('تعذّر تجهيز التصدير.', '$e');
    }
  }

  Future<ServiceRequestResult> _startService() =>
      FlutterForegroundTask.startService(
        serviceId: 701,
        serviceTypes: [ForegroundServiceTypes.dataSync],
        notificationTitle: 'جارٍ تصدير الدرس',
        notificationText: 'التحضير…',
        notificationIcon: const NotificationIcon(
          metaDataName: 'com.qawalib.aldurus.NOTIFICATION_ICON',
        ),
        notificationButtons: const [
          NotificationButton(id: cancelCommand, text: 'إلغاء'),
        ],
        callback: exportTaskEntry,
      );

  /// هواتف كثيرة توقف التطبيق في الخلفية لتوفير البطارية. يُسأل المستخدم مرة
  /// واحدة، ورفضه لا يمنع التصدير.
  Future<void> _askBattery(ExportFiles files) async {
    if (await files.askedBattery.exists() ||
        await FlutterForegroundTask.isIgnoringBatteryOptimizations) {
      return;
    }
    await files.askedBattery.create();
    try {
      await FlutterForegroundTask.requestIgnoreBatteryOptimization();
    } catch (e) {
      debugPrint('battery request failed: $e');
    }
  }

  void cancel() {
    if (phase != ExportPhase.running) return;
    _set(ExportPhase.cancelling);
    FlutterForegroundTask.sendDataToTask(cancelCommand);
  }

  /// يُغلق نتيجة التصدير الأخيرة بعد أن يراها المستخدم. ملف الفيديو يبقى.
  Future<void> acknowledge() async {
    if (isBusy) return;
    final files = await ExportFiles.open();
    for (final f in [files.result, files.job, files.runs]) {
      if (await f.exists()) await f.delete();
    }
    _set(ExportPhase.idle);
  }

  Future<bool> saveToGallery() async {
    final path = outputPath;
    if (path == null) return false;
    try {
      if (!await Gal.requestPermission(toAlbum: true)) return false;
      await Gal.putVideo(path, album: galleryAlbum);
    } on GalException {
      return false;
    }
    inGallery = true;
    final files = await ExportFiles.open();
    await files.result.writeAsString(
      jsonEncode({'type': 'done', 'path': path, 'inGallery': true}),
    );
    notifyListeners();
    return true;
  }

  /// لقطة JPG للحظة [at] من الفيديو الأصلي، بنفس مرشّحات التصدير، فتطابق الفيديو النهائي تماماً.
  Future<String> snapshot(
    LessonTemplate t,
    SourceVideo video,
    Duration at,
  ) async {
    final dir = Directory(
      p.join((await getTemporaryDirectory()).path, 'snapshot'),
    );
    await dir.create(recursive: true);
    final top = p.join(dir.path, 'top.rgba');
    final out = p.join(dir.path, '${_fileName(t.name)}.jpg');
    try {
      final (spec, _) = await _prepare(t, video, top);
      // آخر أجزاء الثانية قد لا تحوي إطاراً.
      final last = Duration(
        milliseconds: math.max(0, video.duration.inMilliseconds - 500),
      );
      final session = await FFmpegKit.executeWithArguments(
        buildSnapshotArgs(spec, at > last ? last : at, out),
      );
      final ok = ReturnCode.isSuccess(await session.getReturnCode());
      if (!ok || !await File(out).exists()) {
        throw ExportException(
          'تعذّر حفظ اللقطة.',
          await session.getAllLogsAsString() ?? '',
        );
      }
      return out;
    } finally {
      final f = File(top);
      if (await f.exists()) await f.delete();
    }
  }

  /// يكتب الطبقة العليا ويرجع وصف التركيب، وهل للفيديو صوت.
  Future<(ComposeSpec, bool)> _prepare(
    LessonTemplate t,
    SourceVideo video,
    String topPath,
  ) async {
    if (!await File(video.path).exists()) {
      throw const ExportException('ملف الفيديو لم يعد موجوداً. اختره من جديد.');
    }
    final session = await FFprobeKit.getMediaInformation(video.path);
    final info = session.getMediaInformation();
    if (info == null) {
      throw ExportException(
        'تعذّرت قراءة ملف الفيديو.',
        await session.getAllLogsAsString() ?? '',
      );
    }
    var copyAudio = false, hasAudio = false;
    var assume709 = false;
    for (final s in info.getStreams().reversed) {
      if (s.getType() == 'audio') {
        hasAudio = true;
        copyAudio = s.getCodec() == 'aac';
      }
      if (s.getType() == 'video') {
        final space = s.getStringProperty('color_space');
        assume709 =
            (space == null || space == 'unknown') &&
            math.max(s.getWidth() ?? 0, s.getHeight() ?? 0) >= 1280;
      }
    }
    final size = Size(t.width.toDouble(), t.height.toDouble());
    final b = t.shape.bounds;
    final gap = Rect.fromLTRB(
      b.left * size.width,
      b.top * size.height,
      b.right * size.width,
      b.bottom * size.height,
    );
    final placement = Placement.compute(video.size, gap, t.framing);
    final loaded = await loadImage(t.imagePath, maxSide: maxTemplateSide);
    loaded.image.dispose();
    if (loaded.pixels.width != t.width || loaded.pixels.height != t.height) {
      throw const ExportException('صورة القالب تغيّرت. أعد اختيارها.');
    }
    await compute(_writeTopLayer, (
      TopLayerRequest(
        image: loaded.pixels,
        polygon: t.shape.toPolygon(size),
        chroma: t.shape.kind == ShapeKind.chroma ? ChromaKey.of(t.shape) : null,
        effects: t.effects,
        videoRect: !t.effects.blurFill && !placement.covers(gap)
            ? evenOutward(placement.dst)
            : null,
      ),
      topPath,
    ));
    return (
      ComposeSpec(
        videoPath: video.path,
        topLayerPath: topPath,
        canvasWidth: t.width,
        canvasHeight: t.height,
        videoSize: video.size,
        gap: gap,
        placement: placement,
        effects: t.effects,
        assumeBt709: assume709,
        copyAudio: copyAudio,
      ),
      hasAudio,
    );
  }

  void _onTaskData(Object data) {
    if (data is Map) _apply(data.cast<String, dynamic>());
  }

  void _apply(Map<String, dynamic> m) {
    switch (m['type']) {
      case 'progress':
        percent = m['percent'] as int;
        if (phase == ExportPhase.cancelling) return;
        _set(ExportPhase.running);
      case 'done':
        percent = 100;
        outputPath = m['path'] as String;
        inGallery = m['inGallery'] as bool;
        _set(ExportPhase.done);
      case 'cancelled':
        _set(ExportPhase.cancelled);
      case 'failed':
        _fail(
          m['message'] as String? ?? 'فشل التصدير.',
          m['details'] as String? ?? '',
        );
    }
  }

  void _fail(String message, [String details = '']) {
    error = message;
    errorDetails = details;
    _set(ExportPhase.failed);
  }

  void _set(ExportPhase p) {
    phase = p;
    notifyListeners();
  }

  /// منتقي الملفات ينسخ الفيديو أو الصوت إلى ذاكرة التطبيق المؤقتة؛ نحذف النسخة بعد
  /// الاستغناء عنها، إلا إن كان التصدير ما زال يقرأ منها.
  Future<void> discardCopy(String? path) async {
    if (path == null || isBusy) return;
    try {
      final cache = (await getTemporaryDirectory()).path;
      final f = File(path);
      if (p.isWithin(cache, path) && await f.exists()) await f.delete();
    } catch (e) {
      debugPrint('cleanup failed: $e');
    }
  }

  static String _fileName(String name) {
    final clean = name
        .replaceAll(RegExp(r'[\\/:*?"<>|\x00-\x1f.%]'), ' ')
        .trim();
    final n = DateTime.now();
    String two(int v) => v.toString().padLeft(2, '0');
    final stamp =
        '${n.year}${two(n.month)}${two(n.day)}'
        '_${two(n.hour)}${two(n.minute)}${two(n.second)}';
    return '${clean.isEmpty ? 'درس' : String.fromCharCodes(clean.runes.take(40))}'
        '_$stamp';
  }
}

void _writeTopLayer((TopLayerRequest, String) a) =>
    File(a.$2).writeAsBytesSync(buildTopLayer(a.$1), flush: true);
