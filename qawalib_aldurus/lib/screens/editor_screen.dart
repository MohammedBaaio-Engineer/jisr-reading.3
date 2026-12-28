import 'dart:io';
import 'dart:ui' as ui;

import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';
import 'package:gal/gal.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path/path.dart' as p;
import 'package:share_plus/share_plus.dart';

import '../app.dart';
import '../models/lesson_template.dart';
import '../models/shape_spec.dart';
import '../models/video_framing.dart';
import '../services/editor_controller.dart';
import '../services/export_service.dart';
import '../services/export_task.dart' show galleryAlbum;
import '../services/timeline_player.dart';
import '../theme.dart';
import '../widgets/composite_preview.dart';
import '../widgets/dialogs.dart';
import '../widgets/effects_panel.dart';
import '../widgets/montage_panels.dart';
import '../widgets/side_panel.dart';
import '../widgets/timeline_view.dart';
import 'crop_screen.dart';
import 'export_screen.dart';
import 'place_screen.dart';
import 'shape_editor_screen.dart';

/// لوحات الأدوات التي تُفتح مكان الخط الزمني.
enum _Panel {
  side('جانبي'),
  place('الموضع'),
  sound('الصوت'),
  length('المدة'),
  speed('السرعة'),
  edges('الحواف'),
  colors('الألوان'),
  ornaments('الزخارف');

  const _Panel(this.title);
  final String title;
}

class EditorScreen extends StatefulWidget {
  const EditorScreen({super.key, required this.template, this.isNew = false});

  final LessonTemplate template;

  /// صورة جديدة: نسأل عن مكان الفيديو أولاً.
  final bool isNew;

  @override
  State<EditorScreen> createState() => _EditorScreenState();
}

class _EditorScreenState extends State<EditorScreen>
    with WidgetsBindingObserver {
  late final _c = EditorController(widget.template, isNew: widget.isNew);
  final _picker = ImagePicker();
  ui.FragmentProgram? _sharpen;
  _Panel? _panel;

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
    if (widget.isNew && mounted) await _askPlace();
  }

  /// صورة جديدة: هل فيها إطار للشيخ أم يكون الفيديو جانبياً؟ الرجوع من تحديد
  /// الإطار يعيد السؤال، والرجوع من السؤال يعيد إلى الرئيسية.
  Future<void> _askPlace() async {
    while (true) {
      final base = _c.base;
      if (base == null || !mounted) return;
      final answer = await Navigator.push<PlaceAnswer>(
        context,
        MaterialPageRoute(builder: (_) => PlaceScreen(image: base.image)),
      );
      if (!mounted) return;
      if (answer == null) return Navigator.pop(context);
      if (answer.side case final side?) return _c.setSide(side);
      if (await _editShape(detect: true)) return;
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) _c.player?.pause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    exportService.discardCopy(_c.videoPath);
    exportService.discardCopy(_c.montage.sound?.path);
    _c.dispose();
    super.dispose();
  }

  // ---- الأوامر ----

  /// يرجع true إن اعتمد المستخدم الشكل.
  Future<bool> _editShape({bool detect = false}) async {
    final base = _c.base;
    if (base == null) return false;
    await _c.player?.pause();
    if (!mounted) return false;
    final shape = await Navigator.push<ShapeSpec>(
      context,
      MaterialPageRoute(
        builder: (_) => ShapeEditorScreen(
          base: base,
          initial: _c.template.shape,
          detect: detect,
        ),
      ),
    );
    if (shape == null || !mounted) return false;
    _c.setShape(shape);
    return true;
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
      if (old != path) await exportService.discardCopy(old);
    } catch (_) {
      if (mounted) {
        showMessage(context, 'هذا الفيديو لا يمكن تشغيله على جهازك.');
      }
    }
  }

  Future<void> _pickSoundFromVideo() async {
    final XFile? file;
    try {
      file = await _picker.pickVideo(source: ImageSource.gallery);
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح المعرض.');
      return;
    }
    if (file != null) await _useSound(file.path, 'صوت من فيديو');
  }

  Future<void> _pickSoundFile() async {
    final PlatformFile? file;
    try {
      file = await FilePicker.pickFile(type: FileType.audio);
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر فتح الملفات.');
      return;
    }
    final path = file?.path;
    if (path != null) {
      await _useSound(path, p.basenameWithoutExtension(file!.name));
    }
  }

  Future<void> _useSound(String path, String name) async {
    if (!mounted) return;
    try {
      await withProgress(
        context,
        'قراءة الصوت…',
        () => _c.setSound(path, name),
      );
    } on NoSoundException {
      if (mounted) showMessage(context, 'هذا الملف لا يحتوي على صوت.');
    } catch (_) {
      if (mounted) showMessage(context, 'تعذّر تشغيل هذا الصوت على جهازك.');
    }
  }

  Future<void> _removeSound() async {
    final path = _c.montage.sound?.path;
    await _c.removeSound();
    await exportService.discardCopy(path);
  }

  Future<void> _crop() async {
    final v = _c.video;
    if (v == null) return;
    await _c.player?.pause();
    if (!mounted) return;
    final crop = await Navigator.push<Rect>(
      context,
      MaterialPageRoute(
        builder: (_) => CropScreen(video: v, initial: _c.template.framing.crop),
      ),
    );
    if (!mounted) return;
    if (crop != null) _c.setCrop(crop);
    await v.pause();
    await _c.player?.seek(_c.player!.position);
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
        ratioChanged && _c.template.shape.kind != ShapeKind.chroma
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
    final player = _c.player!;
    await player.pause();
    final at = Duration(milliseconds: player.plan.sourceAt(player.position));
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
      final player = _c.player!;
      await player.pause();
      if (!mounted) return;
      final t = _c.template;
      final ok = await confirm(
        context,
        title: 'تصدير الفيديو',
        body:
            'المقاس: ${t.width} × ${t.height}\n'
            'المدة: ${formatDuration(Duration(milliseconds: player.plan.totalMs))}\n\n'
            'يمكنك مغادرة التطبيق أثناء التصدير.',
        action: 'ابدأ',
      );
      if (!ok || !mounted) return;
      exportService.start(t, video, _c.montage);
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
        canPop: !_c.dirty && _panel == null && _c.selected == null,
        onPopInvokedWithResult: (didPop, _) {
          if (didPop) return;
          if (_panel != null) {
            setState(() => _panel = null);
          } else if (_c.selected != null) {
            _c.select(null);
          } else {
            _leave();
          }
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
                    padding: const EdgeInsets.fromLTRB(8, 4, 8, 8),
                    child: CompositePreview(controller: _c, sharpen: _sharpen),
                  ),
                ),
                if (_c.player case final player?)
                  _Transport(
                    key: ObjectKey(player),
                    player: player,
                    controller: _c,
                  ),
                // ارتفاع ثابت: لا تتحرك المعاينة عند فتح لوحة أو إغلاقها.
                Material(
                  color: AppColors.surface,
                  child: SizedBox(
                    height: TimelineView.height + 76,
                    child: _panel == null
                        ? _timelineAndTools()
                        : _openPanel(_panel!),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );

  Widget _timelineAndTools() => Column(
    children: [
      SizedBox(
        height: TimelineView.height,
        child: _c.player == null
            ? Center(
                child: FilledButton.icon(
                  onPressed: _c.base == null ? null : _pickVideo,
                  icon: const Icon(Icons.add),
                  label: const Text('إضافة فيديو الشيخ'),
                ),
              )
            : TimelineView(
                key: ObjectKey(_c.player),
                controller: _c,
                player: _c.player!,
                onTap: (t) => switch (t) {
                  Track.image => _editShape(),
                  Track.video => setState(() => _panel = _Panel.place),
                  Track.sound => setState(() => _panel = _Panel.sound),
                },
              ),
      ),
      const Divider(height: 1),
      SizedBox(
        height: 75,
        child: _c.selected == null ? _tools() : _clipTools(_c.selected!),
      ),
    ],
  );

  Widget _tools() {
    final image = _c.base != null, video = _c.hasVideo;
    VoidCallback open(_Panel p) =>
        () => setState(() => _panel = p);
    return ListView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      children: [
        for (final (icon, label, on, action) in [
          (Icons.format_shapes, 'الفراغ', image, () => _editShape()),
          (Icons.view_sidebar_outlined, 'جانبي', image, open(_Panel.side)),
          (Icons.movie_outlined, 'الفيديو', image, _pickVideo),
          (Icons.content_cut, 'القص', video, () => _openCut(sound: false)),
          (Icons.crop, 'قص الإطار', video, _crop),
          (Icons.open_with, 'الموضع', video, open(_Panel.place)),
          (Icons.music_note, 'الصوت', video, open(_Panel.sound)),
          (Icons.timer_outlined, 'المدة', video, open(_Panel.length)),
          (Icons.speed, 'السرعة', video, open(_Panel.speed)),
          (Icons.blur_on, 'الحواف', image, open(_Panel.edges)),
          (Icons.tune, 'الألوان', image, open(_Panel.colors)),
          (Icons.layers_outlined, 'الزخارف', image, open(_Panel.ornaments)),
          (Icons.image_outlined, 'تبديل الصورة', image, _replaceImage),
        ])
          _Tool(icon: icon, label: label, onTap: on ? action : null),
      ],
    );
  }

  /// يعيد الخط الزمني ويحدد الجزء الذي تحت المؤشر.
  void _openCut({required bool sound}) {
    if (!_c.selectAtCursor(sound: sound)) {
      _c.select((sound: sound, index: 0));
    }
    setState(() => _panel = null);
  }

  /// أدوات الجزء المحدد. التقسيم والقص عند المؤشر الأبيض.
  Widget _clipTools(ClipRef clip) {
    final sound = clip.sound;
    void need(bool done, String message) {
      if (!done) showMessage(context, message);
    }

    void trim(bool before) => need(
      _c.trimAtCursor(sound: sound, before: before),
      'حرّك الخط الزمني حتى يقع المؤشر داخل المقطع.',
    );
    return Row(
      children: [
        IconButton(
          tooltip: 'رجوع إلى الأدوات',
          onPressed: () => _c.select(null),
          icon: const Icon(Icons.keyboard_arrow_down),
        ),
        const VerticalDivider(width: 1, indent: 14, endIndent: 14),
        Expanded(
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            children: [
              for (final (icon, label, action) in [
                (
                  Icons.content_cut,
                  'تقسيم',
                  () => need(
                    _c.split(sound: sound),
                    'حرّك الخط الزمني حتى يقع المؤشر حيث تريد التقسيم.',
                  ),
                ),
                (Icons.delete_outline, 'حذف', () => _deleteClip(sound)),
                (Icons.first_page, 'حذف ما قبله', () => trim(true)),
                (Icons.last_page, 'حذف ما بعده', () => trim(false)),
                if (sound)
                  (
                    Icons.music_note,
                    'الصوت',
                    () => setState(() => _panel = _Panel.sound),
                  )
                else ...[
                  (
                    Icons.open_with,
                    'الموضع',
                    () => setState(() => _panel = _Panel.place),
                  ),
                  (
                    Icons.speed,
                    'السرعة',
                    () => setState(() => _panel = _Panel.speed),
                  ),
                ],
              ])
                _Tool(icon: icon, label: label, onTap: action),
            ],
          ),
        ),
      ],
    );
  }

  void _deleteClip(bool sound) {
    if (_c.deleteSelected()) return;
    sound
        ? _removeSound()
        : showMessage(context, 'هذا الجزء الوحيد. قسّمه أولاً ثم احذف جزءاً.');
  }

  Widget _openPanel(_Panel panel) {
    final e = _c.template.effects;
    final player = _c.player;
    return Column(
      children: [
        SizedBox(
          height: 46,
          child: Row(
            children: [
              const SizedBox(width: 16),
              Expanded(
                child: Text(
                  panel.title,
                  style: Theme.of(context).textTheme.titleSmall,
                ),
              ),
              IconButton(
                tooltip: 'تم',
                onPressed: () => setState(() => _panel = null),
                icon: const Icon(Icons.check, color: AppColors.accent),
              ),
              const SizedBox(width: 4),
            ],
          ),
        ),
        const Divider(height: 1),
        Expanded(
          child: SingleChildScrollView(
            key: ValueKey(panel),
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
            child: switch (panel) {
              _Panel.side => SidePanel(value: _c.side, onChanged: _c.setSide),
              _Panel.place => _placePanel(),
              _Panel.sound => SoundPanel(
                value: _c.montage,
                onChanged: _c.setMontage,
                onPickVideo: _pickSoundFromVideo,
                onPickFile: _pickSoundFile,
                onRemove: _removeSound,
                onCut: () => _openCut(sound: true),
                videoMs: player!.plan.playedMs,
              ),
              _Panel.length => LengthPanel(
                value: _c.montage,
                plan: player!.plan,
                onChanged: _c.setMontage,
              ),
              _Panel.speed => SpeedPanel(
                value: _c.montage,
                plan: player!.plan,
                onChanged: _c.setMontage,
              ),
              _Panel.edges => EdgeEffects(value: e, onChanged: _c.setEffects),
              _Panel.colors => ColorEffects(
                value: e,
                onChanged: _c.setEffects,
                sharpenPreview: ui.ImageFilter.isShaderFilterSupported,
              ),
              _Panel.ornaments => _ornamentsPanel(),
            },
          ),
        ),
      ],
    );
  }

  Widget _placePanel() {
    final e = _c.template.effects;
    final zoom = _c.template.framing.zoom;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            OutlinedButton.icon(
              onPressed: _c.coverGap,
              icon: const Icon(Icons.fullscreen),
              label: const Text('ملء الفراغ'),
            ),
            OutlinedButton.icon(
              onPressed: _c.containInGap,
              icon: const Icon(Icons.fit_screen_outlined),
              label: const Text('الفيديو كاملاً'),
            ),
          ],
        ),
        Row(
          children: [
            const SizedBox(width: 92, child: Text('الحجم')),
            Expanded(
              child: Slider(
                min: VideoFraming.minZoom,
                max: 3,
                value: zoom.clamp(VideoFraming.minZoom, 3),
                onChanged: _c.setZoom,
              ),
            ),
            SizedBox(
              width: 52,
              child: Text(
                '${(zoom * 100).round()}%',
                textDirection: TextDirection.ltr,
              ),
            ),
          ],
        ),
        const Text(
          'الفيديو تحت الصورة: حرّكه بإصبع على المعاينة وكبّره بإصبعين.',
          style: TextStyle(color: AppColors.dim),
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          dense: true,
          title: const Text('تعبئة مموّهة للفراغ الناقص'),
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

  Widget _ornamentsPanel() {
    final e = _c.template.effects;
    if (_c.template.shape.kind == ShapeKind.chroma) {
      return const Text(
        'المنطقة الشفافة تُبقي الزخارف والكتابة فوق الفيديو تلقائياً.',
      );
    }
    return Column(
      children: [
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
}

class _Tool extends StatelessWidget {
  const _Tool({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final color = onTap == null ? const Color(0xFF5A5A5A) : AppColors.text;
    return InkWell(
      onTap: onTap,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 66),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // الزمن يسير من اليسار، فلا تُعكس أيقونات القص.
              Icon(
                icon,
                size: 24,
                color: color,
                textDirection: TextDirection.ltr,
              ),
              const SizedBox(height: 6),
              Text(label, style: TextStyle(fontSize: 11, color: color)),
            ],
          ),
        ),
      ),
    );
  }
}

/// الوقت وزر التشغيل بين المعاينة والخط الزمني.
class _Transport extends StatelessWidget {
  const _Transport({super.key, required this.player, required this.controller});
  final EditorController controller;
  final TimelinePlayer player;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: player,
    builder: (context, _) {
      String time(int ms) => formatDuration(Duration(milliseconds: ms));
      return SizedBox(
        height: 44,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Align(
              alignment: Alignment.centerLeft,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Text(
                  '${time(player.position)} / ${time(player.plan.totalMs)}',
                  textDirection: TextDirection.ltr,
                  style: const TextStyle(fontSize: 12, color: AppColors.dim),
                ),
              ),
            ),
            IconButton(
              tooltip: player.playing ? 'إيقاف' : 'تشغيل',
              iconSize: 30,
              onPressed: player.toggle,
              icon: Icon(player.playing ? Icons.pause : Icons.play_arrow),
            ),
            Align(
              alignment: Alignment.centerRight,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    tooltip: 'إلى البداية',
                    onPressed: () => player.seek(0),
                    icon: const Icon(Icons.skip_previous, size: 20),
                  ),
                  IconButton(
                    tooltip: 'تراجع',
                    onPressed: controller.canUndo ? controller.undo : null,
                    icon: const Icon(Icons.undo, size: 20),
                  ),
                  IconButton(
                    tooltip: 'إعادة',
                    onPressed: controller.canRedo ? controller.redo : null,
                    icon: const Icon(Icons.redo, size: 20),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    },
  );
}
