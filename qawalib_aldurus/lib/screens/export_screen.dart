import 'package:gal/gal.dart';
import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

import '../app.dart';
import '../services/export_service.dart';
import '../widgets/dialogs.dart';

/// حالة التصدير الحالي أو نتيجة آخر تصدير.
class ExportScreen extends StatelessWidget {
  const ExportScreen({super.key});

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: exportService,
    builder: (context, _) => Scaffold(
      appBar: AppBar(title: const Text('التصدير')),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(28),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: _content(context),
              ),
            ),
          ),
        ),
      ),
    ),
  );

  List<Widget> _content(BuildContext context) {
    final s = exportService;
    final text = Theme.of(context).textTheme;
    Widget title(String t) =>
        Text(t, style: text.headlineSmall, textAlign: TextAlign.center);
    Widget icon(IconData i, Color c) => Icon(i, size: 72, color: c);
    final scheme = Theme.of(context).colorScheme;
    const gap = SizedBox(height: 16);

    Future<void> close() async {
      await exportService.acknowledge();
      if (context.mounted) Navigator.pop(context);
    }

    switch (s.phase) {
      case ExportPhase.preparing:
        return [
          title('جارٍ التحضير…'),
          gap,
          const LinearProgressIndicator(),
          gap,
          const Text(
            'ابقَ هنا لحظات، ثم يمكنك مغادرة التطبيق.',
            textAlign: TextAlign.center,
          ),
        ];
      case ExportPhase.running:
      case ExportPhase.cancelling:
        final cancelling = s.phase == ExportPhase.cancelling;
        return [
          Text(
            '${s.percent}%',
            style: text.displayMedium,
            textAlign: TextAlign.center,
            textDirection: TextDirection.ltr,
          ),
          gap,
          LinearProgressIndicator(
            value: cancelling ? null : s.percent / 100,
            minHeight: 8,
            borderRadius: BorderRadius.circular(4),
          ),
          gap,
          const Text(
            'يمكنك مغادرة التطبيق؛ يستمر التصدير وتتابعه من الإشعار.',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          OutlinedButton(
            onPressed: cancelling ? null : s.cancel,
            child: Text(cancelling ? 'جارٍ الإلغاء…' : 'إلغاء التصدير'),
          ),
        ];
      case ExportPhase.done:
        return [
          icon(Icons.check_circle, scheme.primary),
          gap,
          title('اكتمل التصدير'),
          gap,
          Text(
            s.inGallery
                ? 'حُفظ الفيديو في المعرض، ألبوم «قوالب الدروس».'
                : 'الفيديو جاهز، لكنه لم يُحفظ في المعرض بعد.',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          FilledButton.icon(
            onPressed: () => SharePlus.instance.share(
              ShareParams(files: [XFile(s.outputPath!, mimeType: 'video/mp4')]),
            ),
            icon: const Icon(Icons.share),
            label: const Text('مشاركة'),
          ),
          const SizedBox(height: 8),
          if (s.inGallery)
            OutlinedButton.icon(
              onPressed: Gal.open,
              icon: const Icon(Icons.photo_library_outlined),
              label: const Text('فتح المعرض'),
            )
          else
            OutlinedButton.icon(
              onPressed: () async {
                final ok = await s.saveToGallery();
                if (!ok && context.mounted) {
                  showMessage(context, 'تعذّر الحفظ. اسمح بالوصول إلى المعرض.');
                }
              },
              icon: const Icon(Icons.save_alt),
              label: const Text('حفظ في المعرض'),
            ),
          TextButton(onPressed: close, child: const Text('إغلاق')),
        ];
      case ExportPhase.failed:
        return [
          icon(Icons.error_outline, scheme.error),
          gap,
          title(s.error),
          if (s.errorDetails.isNotEmpty)
            ExpansionTile(
              title: const Text('تفاصيل تقنية'),
              children: [
                SelectableText(
                  s.errorDetails,
                  textDirection: TextDirection.ltr,
                  style: text.bodySmall,
                ),
              ],
            ),
          gap,
          FilledButton(onPressed: close, child: const Text('رجوع')),
        ];
      case ExportPhase.cancelled:
      case ExportPhase.idle:
        return [
          icon(Icons.cancel_outlined, scheme.outline),
          gap,
          title(
            s.phase == ExportPhase.idle
                ? 'لا يوجد تصدير حالياً'
                : 'أُلغي التصدير',
          ),
          const SizedBox(height: 24),
          FilledButton(onPressed: close, child: const Text('رجوع')),
        ];
    }
  }
}
