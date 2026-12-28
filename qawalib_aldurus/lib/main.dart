import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_foreground_task/flutter_foreground_task.dart';

import 'app.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // منفذ التواصل بين الواجهة وخدمة التصدير.
  FlutterForegroundTask.initCommunicationPort();
  unawaited(_restore());
  runApp(const LessonsApp());
}

Future<void> _restore() async {
  try {
    await templateStore.load();
    await exportService.attach();
  } catch (e) {
    debugPrint('restore failed: $e');
  }
}
