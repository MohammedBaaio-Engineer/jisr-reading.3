import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:ffmpeg_kit_flutter_new/ffmpeg_kit.dart';
import 'package:ffmpeg_kit_flutter_new/ffmpeg_session.dart';
import 'package:ffmpeg_kit_flutter_new/return_code.dart';
import 'package:flutter_foreground_task/flutter_foreground_task.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:gal/gal.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

/// ألبوم المعرض الذي تُحفظ فيه النتائج.
const galleryAlbum = 'قوالب الدروس';

const cancelCommand = 'cancel';

/// ملفات التواصل بين الواجهة والخدمة. تبقى على القرص ليعرف التطبيق نتيجة
/// التصدير حتى لو أُغلق وأُعيد فتحه.
class ExportFiles {
  ExportFiles(this.dir);
  final Directory dir;

  static Future<ExportFiles> open() async {
    final dir = Directory(
      p.join((await getApplicationSupportDirectory()).path, 'export'),
    );
    await dir.create(recursive: true);
    return ExportFiles(dir);
  }

  File get job => File(p.join(dir.path, 'job.json'));
  File get result => File(p.join(dir.path, 'result.json'));

  /// المقطع المعالَج مرة واحدة قبل تكراره.
  File get clip => File(p.join(dir.path, 'clip.mov'));
  File get topLayer => File(p.join(dir.path, 'top.rgba'));
}

@pragma('vm:entry-point')
void exportTaskEntry() {
  FlutterForegroundTask.setTaskHandler(ExportTaskHandler());
}

/// يعمل داخل محرّك الخدمة الأمامية، لا داخل واجهة التطبيق؛ ولهذا يستمر التصدير
/// والحفظ في المعرض حتى لو أزال المستخدم التطبيق من قائمة التطبيقات الأخيرة.
class ExportTaskHandler extends TaskHandler {
  FFmpegSession? _session;
  bool _cancelled = false;
  bool _finished = false;
  int _lastPercent = -1;
  DateTime _lastNotification = DateTime.fromMillisecondsSinceEpoch(0);

  @override
  Future<void> onStart(DateTime timestamp, TaskStarter starter) async {
    // لا ننتظر هنا: التصدير طويل ويجب أن ترجع onStart سريعاً.
    unawaited(_run());
  }

  Future<void> _run() async {
    final files = await ExportFiles.open();
    try {
      final job =
          jsonDecode(await files.job.readAsString()) as Map<String, dynamic>;
      final output = job['output'] as String;
      if (_cancelled) return await _finish(files, {'type': 'cancelled'});

      var before = 0.0;
      for (final step in (job['steps'] as List).cast<Map<String, dynamic>>()) {
        final durationMs = step['durationMs'] as int;
        final weight = (step['weight'] as num).toDouble(), base = before;
        final done = Completer<void>();
        _session = await FFmpegKit.executeWithArgumentsAsync(
          (step['args'] as List).cast<String>(),
          (_) {
            if (!done.isCompleted) done.complete();
          },
          null,
          (stats) {
            if (durationMs <= 0) return;
            final t = (stats.getTime() / durationMs).clamp(0.0, 1.0);
            _onProgress(base + weight * t);
          },
        );
        // ربما ضُغط "إلغاء" قبل أن نعرف رقم الجلسة.
        if (_cancelled) await FFmpegKit.cancel(_session!.getSessionId());
        await done.future;

        final code = await _session!.getReturnCode();
        if (_cancelled || ReturnCode.isCancel(code)) {
          await _deleteQuietly(File(output));
          return await _finish(files, {'type': 'cancelled'});
        }
        if (!ReturnCode.isSuccess(code)) {
          final log = await _session!.getAllLogsAsString() ?? '';
          await _deleteQuietly(File(output));
          return await _finish(files, {
            'type': 'failed',
            'details': log.length > 1500
                ? log.substring(log.length - 1500)
                : log,
          });
        }
        before += weight;
      }

      var inGallery = true;
      try {
        await Gal.putVideo(output, album: galleryAlbum);
      } on GalException {
        inGallery = false; // تعرض الواجهة زر حفظ لإعادة المحاولة.
      }
      await _finish(files, {
        'type': 'done',
        'path': output,
        'inGallery': inGallery,
      });
    } catch (e) {
      await _finish(files, {'type': 'failed', 'details': '$e'});
    }
  }

  void _onProgress(double fraction) {
    if (_finished || _cancelled) return;
    final percent = (fraction * 100).clamp(0, 99).floor();
    if (percent == _lastPercent) return;
    _lastPercent = percent;
    FlutterForegroundTask.sendDataToMain({
      'type': 'progress',
      'percent': percent,
    });
    // النظام يتجاهل تحديثات الإشعار المتلاحقة، فنكتفي بواحد في الثانية.
    final now = DateTime.now();
    if (now.difference(_lastNotification).inMilliseconds >= 1000) {
      _lastNotification = now;
      FlutterForegroundTask.updateService(notificationText: 'اكتمل $percent%');
    }
  }

  Future<void> _finish(ExportFiles files, Map<String, Object> result) async {
    if (_finished) return;
    _finished = true;
    final tmp = File('${files.result.path}.tmp');
    await tmp.writeAsString(jsonEncode(result), flush: true);
    await tmp.rename(files.result.path);
    await _deleteQuietly(files.topLayer);
    await _deleteQuietly(files.clip);
    FlutterForegroundTask.sendDataToMain(result);
    if (result['type'] != 'cancelled') {
      try {
        await _notifyResult(success: result['type'] == 'done');
      } catch (_) {
        // إذن الإشعارات مرفوض؛ النتيجة محفوظة وستظهر داخل التطبيق.
      }
    }
    await FlutterForegroundTask.stopService();
  }

  Future<void> _notifyResult({required bool success}) async {
    final plugin = FlutterLocalNotificationsPlugin();
    await plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('ic_stat_lessons'),
      ),
    );
    await plugin.show(
      id: 702,
      title: success ? 'اكتمل تصدير الدرس' : 'تعذّر تصدير الدرس',
      body: 'اضغط لفتح التطبيق',
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(
          'export_result',
          'نتيجة التصدير',
          channelDescription: 'إشعار عند انتهاء تصدير الفيديو',
        ),
      ),
    );
  }

  Future<void> _cancel() async {
    _cancelled = true;
    final id = _session?.getSessionId();
    if (id != null) await FFmpegKit.cancel(id);
  }

  @override
  void onReceiveData(Object data) {
    if (data == cancelCommand) unawaited(_cancel());
  }

  @override
  void onNotificationButtonPressed(String id) {
    if (id == cancelCommand) unawaited(_cancel());
  }

  @override
  void onRepeatEvent(DateTime timestamp) {}

  @override
  Future<void> onDestroy(DateTime timestamp, bool isTimeout) async {
    // النظام أوقف الخدمة قبل الانتهاء (مثلاً تجاوز المهلة اليومية).
    if (!_finished) await _cancel();
  }
}

Future<void> _deleteQuietly(File f) async {
  try {
    if (await f.exists()) await f.delete();
  } on FileSystemException {
    // ملف مؤقت؛ يُنظَّف عند التصدير التالي.
  }
}
