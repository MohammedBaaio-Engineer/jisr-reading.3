import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../app.dart';
import '../models/lesson_template.dart';
import '../services/export_service.dart';
import '../services/image_loader.dart';
import '../widgets/dialogs.dart';
import 'editor_screen.dart';
import 'export_screen.dart';

enum _CardAction { rename, replaceImage, delete }

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _recoverLostImage();
  }

  /// قد يغلق أندرويد التطبيق والمعرض مفتوح إذا قلّت الذاكرة؛ نستعيد الاختيار.
  Future<void> _recoverLostImage() async {
    final lost = await _picker.retrieveLostData();
    final file = lost.file;
    if (file != null && lost.type == RetrieveType.image && mounted) {
      await _openNew(file.path);
    }
  }

  Future<void> _create() async {
    final XFile? file;
    try {
      file = await _picker.pickImage(source: ImageSource.gallery);
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح المعرض.');
      return;
    }
    if (file != null && mounted) await _openNew(file.path);
  }

  Future<void> _openNew(String path) async {
    final ImportedImage img;
    try {
      img = await withProgress(
        context,
        'فتح الصورة…',
        () => importTemplateImage(path),
      );
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح هذه الصورة.');
      return;
    }
    if (!mounted) return;
    await _open(
      LessonTemplate(
        id: '',
        name: 'قالب جديد',
        imagePath: img.path,
        width: img.width,
        height: img.height,
        updatedAt: DateTime.now(),
      ),
      isNew: true,
    );
  }

  Future<void> _open(LessonTemplate t, {bool isNew = false}) => Navigator.push(
    context,
    MaterialPageRoute<void>(
      builder: (_) => EditorScreen(template: t, isNew: isNew),
    ),
  );

  Future<void> _onAction(LessonTemplate t, _CardAction a) async {
    try {
      switch (a) {
        case _CardAction.rename:
          final name = await askName(context, t.name);
          if (name != null) await templateStore.save(t.copyWith(name: name));
        case _CardAction.replaceImage:
          final file = await _picker.pickImage(source: ImageSource.gallery);
          if (file == null || !mounted) return;
          await withProgress(context, 'استبدال الصورة…', () async {
            final img = await importTemplateImage(file.path);
            await templateStore.save(
              t.copyWith(
                imagePath: img.path,
                width: img.width,
                height: img.height,
              ),
            );
          });
          if (mounted) showMessage(context, 'استُبدلت الصورة وبقي الشكل.');
        case _CardAction.delete:
          final ok = await confirm(
            context,
            title: 'حذف القالب؟',
            body: 'سيُحذف «${t.name}» وصورته من التطبيق نهائياً.',
            action: 'حذف',
          );
          if (ok) await templateStore.delete(t);
      }
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر تنفيذ العملية.');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('قوالب الدروس')),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _create,
      icon: const Icon(Icons.add_photo_alternate_outlined),
      label: const Text('قالب جديد'),
    ),
    body: ListenableBuilder(
      listenable: Listenable.merge([templateStore, exportService]),
      builder: (context, _) => Column(
        children: [
          if (exportService.phase != ExportPhase.idle) _exportBanner(context),
          Expanded(
            child: templateStore.items.isEmpty
                ? const _Empty()
                : GridView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                    gridDelegate:
                        const SliverGridDelegateWithMaxCrossAxisExtent(
                          maxCrossAxisExtent: 240,
                          mainAxisSpacing: 12,
                          crossAxisSpacing: 12,
                          childAspectRatio: 0.95,
                        ),
                    itemCount: templateStore.items.length,
                    itemBuilder: (_, i) => _card(templateStore.items[i]),
                  ),
          ),
        ],
      ),
    ),
  );

  Widget _exportBanner(BuildContext context) {
    final s = exportService;
    final label = switch (s.phase) {
      ExportPhase.done => 'اكتمل تصدير الفيديو',
      ExportPhase.failed => 'لم يكتمل التصدير',
      ExportPhase.cancelled => 'أُلغي التصدير',
      ExportPhase.running => 'جارٍ التصدير ${s.percent}%',
      _ => 'جارٍ التصدير…',
    };
    return ListTile(
      tileColor: Theme.of(context).colorScheme.secondaryContainer,
      leading: const Icon(Icons.movie_outlined),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right),
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute<void>(builder: (_) => const ExportScreen()),
      ),
    );
  }

  Widget _card(LessonTemplate t) => Card(
    key: ValueKey(t.id),
    clipBehavior: Clip.antiAlias,
    margin: EdgeInsets.zero,
    child: InkWell(
      onTap: () => _open(t),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: Image.file(
              File(t.imagePath),
              fit: BoxFit.cover,
              cacheWidth: 480,
            ),
          ),
          Row(
            children: [
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  t.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              PopupMenuButton<_CardAction>(
                tooltip: 'خيارات',
                onSelected: (a) => _onAction(t, a),
                itemBuilder: (_) => const [
                  PopupMenuItem(
                    value: _CardAction.replaceImage,
                    child: Text('استبدال الصورة مع الإبقاء على الشكل'),
                  ),
                  PopupMenuItem(
                    value: _CardAction.rename,
                    child: Text('إعادة تسمية'),
                  ),
                  PopupMenuItem(value: _CardAction.delete, child: Text('حذف')),
                ],
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _Empty extends StatelessWidget {
  const _Empty();

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.dashboard_customize_outlined,
            size: 72,
            color: Theme.of(context).colorScheme.outline,
          ),
          const SizedBox(height: 16),
          Text(
            'لا توجد قوالب بعد',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 8),
          const Text(
            'اختر صورة القالب، وحدّد مكان الفيديو فيها، ثم احفظه '
            'لتستخدمه مع كل درس.',
            textAlign: TextAlign.center,
          ),
        ],
      ),
    ),
  );
}
