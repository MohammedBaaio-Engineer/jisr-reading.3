import 'package:material_ui/material_ui.dart';

void showMessage(BuildContext context, String text) =>
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));

Future<bool> confirm(
  BuildContext context, {
  required String title,
  required String body,
  required String action,
}) async {
  final ok = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Text(body),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context, false),
          child: const Text('إلغاء'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(context, true),
          child: Text(action),
        ),
      ],
    ),
  );
  return ok ?? false;
}

/// يسأل عن اسم القالب. يرجع null عند الإلغاء.
Future<String?> askName(BuildContext context, String initial) =>
    showDialog<String>(
      context: context,
      builder: (_) => _NameDialog(initial: initial),
    );

class _NameDialog extends StatefulWidget {
  const _NameDialog({required this.initial});
  final String initial;

  @override
  State<_NameDialog> createState() => _NameDialogState();
}

class _NameDialogState extends State<_NameDialog> {
  late final _text = TextEditingController(text: widget.initial);

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _submit() {
    final v = _text.text.trim();
    if (v.isNotEmpty) Navigator.pop(context, v);
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('اسم القالب'),
    content: TextField(
      controller: _text,
      autofocus: true,
      maxLength: 60,
      decoration: const InputDecoration(hintText: 'مثال: درس الفجر'),
      onSubmitted: (_) => _submit(),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('إلغاء'),
      ),
      FilledButton(onPressed: _submit, child: const Text('حفظ')),
    ],
  );
}

/// يعرض مؤشر انتظار حتى تنتهي [task].
Future<T> withProgress<T>(
  BuildContext context,
  String label,
  Future<T> Function() task,
) async {
  final nav = Navigator.of(context, rootNavigator: true);
  showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (_) => PopScope(
      canPop: false,
      child: AlertDialog(
        content: Row(
          children: [
            const CircularProgressIndicator(),
            const SizedBox(width: 20),
            Expanded(child: Text(label)),
          ],
        ),
      ),
    ),
  );
  try {
    return await task();
  } finally {
    if (nav.mounted) nav.pop();
  }
}

/// يسأل عن مدة بالساعات والدقائق والثواني. يرجعها بالمللي ثانية.
Future<int?> askDuration(BuildContext context, int initialMs) =>
    showDialog<int>(
      context: context,
      builder: (_) => _DurationDialog(initialMs: initialMs),
    );

class _DurationDialog extends StatefulWidget {
  const _DurationDialog({required this.initialMs});
  final int initialMs;

  @override
  State<_DurationDialog> createState() => _DurationDialogState();
}

class _DurationDialogState extends State<_DurationDialog> {
  late final _fields = [
    for (final v in [
      widget.initialMs ~/ 3600000,
      widget.initialMs ~/ 60000 % 60,
      widget.initialMs ~/ 1000 % 60,
    ])
      TextEditingController(text: '$v'),
  ];

  @override
  void dispose() {
    for (final f in _fields) {
      f.dispose();
    }
    super.dispose();
  }

  int get _ms {
    // لوحة المفاتيح العربية قد تكتب الأرقام ٠-٩.
    int read(int i) =>
        int.tryParse(
          String.fromCharCodes(
            _fields[i].text.trim().runes.map(
              (r) => r >= 0x660 && r <= 0x669 ? r - 0x660 + 0x30 : r,
            ),
          ),
        ) ??
        0;
    return (read(0) * 3600 + read(1) * 60 + read(2)) * 1000;
  }

  @override
  Widget build(BuildContext context) {
    final ok = _ms >= 1000 && _ms <= 5 * 3600000;
    return AlertDialog(
      title: const Text('مدة الفيديو الناتج'),
      content: Row(
        spacing: 10,
        children: [
          for (final (i, label) in const ['ساعة', 'دقيقة', 'ثانية'].indexed)
            Expanded(
              child: TextField(
                controller: _fields[i],
                autofocus: i == 1,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                maxLength: 4,
                decoration: InputDecoration(labelText: label, counterText: ''),
                onTap: () => _fields[i].selection = TextSelection(
                  baseOffset: 0,
                  extentOffset: _fields[i].text.length,
                ),
                onChanged: (_) => setState(() {}),
              ),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('إلغاء'),
        ),
        FilledButton(
          onPressed: ok ? () => Navigator.pop(context, _ms) : null,
          child: const Text('تم'),
        ),
      ],
    );
  }
}
