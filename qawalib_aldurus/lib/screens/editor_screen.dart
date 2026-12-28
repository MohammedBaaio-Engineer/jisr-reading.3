import 'dart:io';
import 'dart:ui' as ui;

import 'package:image_picker/image_picker.dart';
import 'package:gal/gal.dart';
import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

import '../app.dart';
import '../models/lesson_template.dart';
import '../models/shape_spec.dart';
import '../services/editor_controller.dart';
import '../services/export_service.dart';
import '../services/export_task.dart' show galleryAlbum;
import '../widgets/composite_preview.dart';
import '../widgets/dialogs.dart';
import '../widgets/effects_panel.dart';
import '../widgets/play_bar.dart';
import 'crop_screen.dart';
import 'export_screen.dart';
import 'shape_editor_screen.dart';

class EditorScreen extends StatefulWidget {
  const EditorScreen({super.key, required this.template, this.isNew = false});

  final LessonTemplate template;

  /// قالب جديد: نفتح تحديد الفراغ مباشرة.
  final bool isNew;

  @override
  State<EditorScreen> createState() => _EditorScreenState();
}

class _EditorScreenState extends State<EditorScreen>
    with WidgetsBindingObserver {
  late final _c = EditorController(widget.template, isNew: widget.isNew);
  final _picker = ImagePicker();
  ui.FragmentProgram? _sharpen;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _start();
  }

  Future<void> _start() async {
    if (ui.ImageFilter.isShaderFilterSupported) {
      ui.FragmentProgram.fromAsset('shaders/sharpen.frag').then((p) {
        if (mounted) setState(() => _sharpen = p);
      });
    }
    await _c.init();
    if (widget.isNew && mounted && _c.base != null) await _editShape();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) _c.video?.pause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    exportService.discardVideoCopy(_c.videoPath);
    _c.dispose();
    super.dispose();
  }

  // ---- الأوامر ----

  Future<void> _editShape() async {
    final base = _c.base;
    if (base == null) return;
    await _c.video?.pause();
    if (!mounted) return;
    final shape = await Navigator.push<ShapeSpec>(
      context,
      MaterialPageRoute(
        builder: (_) =>
            ShapeEditorScreen(base: base, initial: _c.template.shape),
      ),
    );
    if (shape != null && mounted) _c.setShape(shape);
  }

  Future<void> _pickVideo() async {
    final XFile? file;
    try {
      file = await _picker.pickVideo(source: ImageSource.gallery);
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح المعرض.');
      return;
    }
    if (file == null || !mounted) return;
    final path = file.path;
    final old = _c.videoPath;
    try {
      await withProgress(context, 'فتح الفيديو…', () => _c.setVideo(path));
      if (old != path) await exportService.discardVideoCopy(old);
    } catch (_) {
      if (mounted) {
        showMessage(context, 'هذا الفيديو لا يمكن تشغيله على جهازك.');
      }
    }
  }

  Future<void> _crop() async {
    final v = _c.video;
    if (v == null) return;
    final crop = await Navigator.push<Rect>(
      context,
      MaterialPageRoute(
        builder: (_) => CropScreen(video: v, initial: _c.template.framing.crop),
      ),
    );
    if (crop != null && mounted) _c.setCrop(crop);
  }

  Future<void> _replaceImage() async {
    final file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null || !mounted) return;
    try {
      final ratioChanged = await withProgress(
        context,
        'استبدال الصورة…',
        () => _c.replaceImage(file.path),
      );
      if (!mounted) return;
      showMessage(
        context,
        ratioChanged
            ? 'أبعاد الصورة الجديدة مختلفة؛ راجع موضع الفراغ.'
            : 'استُبدلت الصورة وبقي الشكل كما هو.',
      );
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح هذه الصورة.');
    }
  }

  Future<bool> _save() async {
    final t = _c.template;
    var name = t.name;
    if (!t.isSaved) {
      final v = await askName(context, name);
      if (v == null) return false;
      name = v;
    }
    try {
      _c.markSaved(await templateStore.save(_c.template.copyWith(name: name)));
      if (mounted) showMessage(context, 'حُفظ القالب.');
      return true;
    } catch (_) {
      if (mounted) {
        showMessage(context, 'تعذّر الحفظ. تأكد من وجود مساحة كافية.');
      }
      return false;
    }
  }

  Future<void> _snapshot() async {
    final video = _c.sourceVideo;
    if (video == null) return;
    await _c.video!.pause();
    final at = _c.video!.value.position;
    if (!mounted) return;
    try {
      final (path, saved) = await withProgress(
        context,
        'حفظ اللقطة…',
        () async {
          final path = await exportService.snapshot(_c.template, video, at);
          try {
            await Gal.requestPermission(toAlbum: true);
            await Gal.putImage(path, album: galleryAlbum);
            return (path, true);
          } on GalException {
            return (path, false);
          }
        },
      );
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          title: Text(saved ? 'حُفظت اللقطة في المعرض' : 'لم تُحفظ في المعرض'),
          content: Image.file(File(path)),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('إغلاق'),
            ),
            FilledButton.icon(
              onPressed: () =>
                  SharePlus.instance.share(ShareParams(files: [XFile(path)])),
              icon: const Icon(Icons.share),
              label: const Text('مشاركة'),
            ),
          ],
        ),
      );
    } on ExportException catch (e) {
      debugPrint(e.details);
      if (mounted) showMessage(context, e.message);
    } catch (e) {
      debugPrint('$e');
      if (mounted) showMessage(context, 'تعذّر حفظ اللقطة.');
    }
  }

  Future<void> _export() async {
    if (exportService.isBusy) {
      showMessage(context, 'هناك تصدير يعمل الآن.');
    } else {
      final video = _c.sourceVideo;
      if (video == null) return;
      await _c.video!.pause();
      if (!mounted) return;
      final t = _c.template;
      final ok = await confirm(
        context,
        title: 'تصدير الفيديو',
        body:
            'المقاس: ${t.width} × ${t.height}\n'
            'المدة: ${formatDuration(video.duration)}\n\n'
            'يمكنك مغادرة التطبيق أثناء التصدير.',
        action: 'ابدأ',
      );
      if (!ok || !mounted) return;
      exportService.start(t, video);
    }
    if (!mounted) return;
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const ExportScreen()),
    );
  }

  Future<void> _leave() async {
    final choice = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('حفظ التغييرات؟'),
        content: const Text('لم تُحفظ تعديلاتك على هذا القالب.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('خروج دون حفظ'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('حفظ'),
          ),
        ],
      ),
    );
    if (choice == null || !mounted) return;
    if (choice && !await _save()) return;
    if (mounted) Navigator.pop(context);
  }

  // ---- الواجهة ----

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: _c,
    builder: (context, _) {
      final ready = _c.hasVideo && _c.template.shape.isValid;
      return PopScope(
        canPop: !_c.dirty,
        onPopInvokedWithResult: (didPop, _) {
          if (!didPop) _leave();
        },
        child: Scaffold(
          appBar: AppBar(
            title: Text(_c.template.name),
            actions: [
              IconButton(
                tooltip: 'حفظ القالب',
                onPressed: _c.dirty && _c.base != null ? _save : null,
                icon: const Icon(Icons.save_outlined),
              ),
              IconButton(
                tooltip: 'لقطة معاينة',
                onPressed: ready ? _snapshot : null,
                icon: const Icon(Icons.photo_camera_outlined),
              ),
              Padding(
                padding: const EdgeInsetsDirectional.only(end: 8),
                child: FilledButton(
                  onPressed: ready ? _export : null,
                  child: const Text('تصدير'),
                ),
              ),
            ],
          ),
          body: SafeArea(
            child: Column(
              children: [
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: CompositePreview(controller: _c, sharpen: _sharpen),
                  ),
                ),
                if (_c.hasVideo)
                  PlayBar(key: ValueKey(_c.videoPath), video: _c.video!)
                else
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: FilledButton.tonalIcon(
                      onPressed: _c.base == null ? null : _pickVideo,
                      icon: const Icon(Icons.video_library_outlined),
                      label: const Text('اختيار فيديو الشيخ'),
                    ),
                  ),
                _panel(context),
              ],
            ),
          ),
        ),
      );
    },
  );

  Widget _panel(BuildContext context) {
    final e = _c.template.effects;
    Widget page(Widget child) => SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
      child: child,
    );
    return Material(
      color: Theme.of(context).colorScheme.surfaceContainer,
      child: DefaultTabController(
        length: 4,
        child: SizedBox(
          height: 268,
          child: Column(
            children: [
              const TabBar(
                tabs: [
                  Tab(text: 'القالب'),
                  Tab(text: 'الفيديو'),
                  Tab(text: 'الحواف'),
                  Tab(text: 'الألوان'),
                ],
              ),
              Expanded(
                child: TabBarView(
                  // السحب الأفقي محجوز للأشرطة.
                  physics: const NeverScrollableScrollPhysics(),
                  children: [
                    page(_templateTab()),
                    page(_videoTab()),
                    page(EdgeEffects(value: e, onChanged: _c.setEffects)),
                    page(
                      ColorEffects(
                        value: e,
                        onChanged: _c.setEffects,
                        sharpenPreview: ui.ImageFilter.isShaderFilterSupported,
                      ),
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

  Widget _templateTab() {
    final e = _c.template.effects;
    final enabled = _c.base != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            OutlinedButton.icon(
              onPressed: enabled ? _editShape : null,
              icon: const Icon(Icons.format_shapes),
              label: const Text('تعديل الفراغ'),
            ),
            OutlinedButton.icon(
              onPressed: enabled ? _replaceImage : null,
              icon: const Icon(Icons.image_outlined),
              label: const Text('استبدال الصورة مع الإبقاء على الشكل'),
            ),
          ],
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('إبقاء الزخارف فوق الفيديو'),
          subtitle: const Text('كل ما يختلف لونه عن خلفية الفراغ يبقى ظاهراً'),
          value: e.keepOrnaments,
          onChanged: (v) => _c.setEffects(e.copyWith(keepOrnaments: v)),
        ),
        if (e.keepOrnaments)
          EffectSlider(
            label: 'الحساسية',
            value: e.ornamentSensitivity,
            onChanged: (v) => _c.setEffects(e.copyWith(ornamentSensitivity: v)),
          ),
      ],
    );
  }

  Widget _videoTab() {
    final e = _c.template.effects;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            OutlinedButton.icon(
              onPressed: _c.base == null ? null : _pickVideo,
              icon: const Icon(Icons.video_library_outlined),
              label: Text(_c.hasVideo ? 'تغيير الفيديو' : 'اختيار فيديو'),
            ),
            OutlinedButton.icon(
              onPressed: _c.hasVideo ? _crop : null,
              icon: const Icon(Icons.crop),
              label: const Text('قص'),
            ),
            OutlinedButton.icon(
              onPressed: _c.hasVideo ? _c.resetFraming : null,
              icon: const Icon(Icons.center_focus_strong),
              label: const Text('إعادة التوسيط'),
            ),
          ],
        ),
        const SizedBox(height: 8),
        const Text('حرّك الفيديو بإصبع، وكبّره أو صغّره بإصبعين على المعاينة.'),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('تعبئة مموّهة للفراغ الناقص'),
          subtitle: const Text('تظهر عندما لا يغطي الفيديو الفراغ كله'),
          value: e.blurFill,
          onChanged: (v) => _c.setEffects(e.copyWith(blurFill: v)),
        ),
        if (e.blurFill)
          EffectSlider(
            label: 'قوة التمويه',
            value: e.blurStrength,
            onChanged: (v) => _c.setEffects(e.copyWith(blurStrength: v)),
          ),
      ],
    );
  }
}
