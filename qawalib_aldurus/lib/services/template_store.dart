import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../models/lesson_template.dart';

/// القوالب المحفوظة: مجلد لكل قالب فيه template.json وصورة PNG.
class TemplateStore extends ChangeNotifier {
  TemplateStore({this._root});

  Directory? _root;
  List<LessonTemplate> _items = const [];

  List<LessonTemplate> get items => _items;

  Future<Directory> _dir() async => _root ??= Directory(
    p.join((await getApplicationDocumentsDirectory()).path, 'templates'),
  );

  Future<void> load() async {
    final root = await _dir();
    final found = <LessonTemplate>[];
    if (await root.exists()) {
      await for (final entry in root.list()) {
        if (entry is! Directory) continue;
        final json = File(p.join(entry.path, 'template.json'));
        if (!await json.exists()) continue;
        try {
          final map =
              jsonDecode(await json.readAsString()) as Map<String, dynamic>;
          final image = p.join(entry.path, map['image'] as String);
          if (!await File(image).exists()) continue;
          found.add(LessonTemplate.fromJson(map, image));
        } catch (e) {
          // قالب تالف لا يمنع ظهور البقية، ويبقى ملفه على الجهاز كما هو.
          debugPrint('skipping template ${entry.path}: $e');
        }
      }
    }
    _setItems(found);
  }

  /// يحفظ القالب وينسخ صورته إلى مجلده إن لم تكن فيه. يرجع النسخة المحفوظة.
  Future<LessonTemplate> save(LessonTemplate t) async {
    final now = DateTime.now();
    final id = t.isSaved ? t.id : 't${now.microsecondsSinceEpoch}';
    final dir = Directory(p.join((await _dir()).path, id));
    await dir.create(recursive: true);

    var imagePath = t.imagePath;
    if (!p.equals(p.dirname(imagePath), dir.path)) {
      // اسم جديد في كل مرة حتى لا تعرض ذاكرة الصور النسخة القديمة.
      imagePath = p.join(dir.path, 'image_${now.microsecondsSinceEpoch}.png');
      await File(t.imagePath).copy(imagePath);
    }
    final saved = t.copyWith(id: id, imagePath: imagePath, updatedAt: now);

    // كتابة ثم إعادة تسمية: لا يبقى ملف JSON ناقص لو انقطع الحفظ.
    final json = p.join(dir.path, 'template.json');
    await File('$json.tmp').writeAsString(
      const JsonEncoder.withIndent('  ')
          .convert(saved.toJson(p.basename(imagePath))),
      flush: true,
    );
    await File('$json.tmp').rename(json);

    await for (final f in dir.list()) {
      final name = p.basename(f.path);
      if (f is File &&
          name.startsWith('image_') &&
          name != p.basename(imagePath)) {
        await f.delete();
      }
    }
    _setItems([saved, ..._items.where((e) => e.id != id)]);
    return saved;
  }

  Future<void> delete(LessonTemplate t) async {
    if (!t.isSaved) return;
    final dir = Directory(p.join((await _dir()).path, t.id));
    if (await dir.exists()) await dir.delete(recursive: true);
    _setItems(_items.where((e) => e.id != t.id).toList());
  }

  void _setItems(List<LessonTemplate> v) {
    _items = [...v]..sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
    notifyListeners();
  }
}
