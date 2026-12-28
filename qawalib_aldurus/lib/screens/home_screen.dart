import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../app.dart';
import '../models/lesson_template.dart';
import '../services/export_service.dart';
import '../services/image_loader.dart';
import '../core/chroma.dart';
import '../theme.dart';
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
            final px = await loadImage(img.path, maxSide: previewSide);
            px.image.dispose();
            final shape = await compute(refitShape, (px.pixels, t.shape));
            await templateStore.save(
              t.copyWith(
                shape: shape,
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
    body: SafeArea(
      child: ListenableBuilder(
        listenable: Listenable.merge([templateStore, exportService]),
        builder: (context, _) {
          final items = templateStore.items;
          return CustomScrollView(
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
                sliver: SliverList.list(
                  children: [
                    Text(
                      'قوالب الدروس',
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 16),
                    _newButton(context),
                    if (exportService.phase != ExportPhase.idle) ...[
                      const SizedBox(height: 12),
                      _exportBanner(context),
                    ],
                    const SizedBox(height: 28),
                    Text(
                      items.isEmpty ? 'القوالب' : 'القوالب (${items.length})',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ],
                ),
              ),
              if (items.isEmpty)
                const SliverFillRemaining(hasScrollBody: false, child: _Empty())
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                  sliver: SliverGrid.builder(
                    gridDelegate:
                        const SliverGridDelegateWithMaxCrossAxisExtent(
                          maxCrossAxisExtent: 220,
                          mainAxisSpacing: 14,
                          crossAxisSpacing: 12,
                          childAspectRatio: 0.92,
                        ),
                    itemCount: items.length,
                    itemBuilder: (_, i) => _card(items[i]),
                  ),
                ),
            ],
          );
        },
      ),
    ),
  );

  Widget _newButton(BuildContext context) => Material(
    color: AppColors.accent,
    borderRadius: BorderRadius.circular(10),
    child: InkWell(
      onTap: _create,
      borderRadius: BorderRadius.circular(10),
      child: const SizedBox(
        height: 104,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.add, size: 34, color: Colors.black),
            SizedBox(height: 4),
            Text(
              'قالب جديد',
              style: TextStyle(
                color: Colors.black,
                fontSize: 17,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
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
      tileColor: AppColors.raised,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      leading: const Icon(Icons.movie_outlined),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right),
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute<void>(builder: (_) => const ExportScreen()),
      ),
    );
  }

  Widget _card(LessonTemplate t) => InkWell(
    key: ValueKey(t.id),
    borderRadius: BorderRadius.circular(8),
    onTap: () => _open(t),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: ColoredBox(
              color: AppColors.surface,
              child: Image.file(
                File(t.imagePath),
                fit: BoxFit.cover,
                cacheWidth: 480,
              ),
            ),
          ),
        ),
        Row(
          children: [
            const SizedBox(width: 4),
            Expanded(
              child: Text(t.name, maxLines: 1, overflow: TextOverflow.ellipsis),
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
          Text(
            'لا توجد قوالب بعد',
            style: Theme.of(context).textTheme.titleMedium,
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
