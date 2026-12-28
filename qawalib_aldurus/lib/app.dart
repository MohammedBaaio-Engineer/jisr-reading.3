import 'package:material_ui/material_ui.dart';

import 'screens/home_screen.dart';
import 'services/export_service.dart';
import 'services/template_store.dart';

final templateStore = TemplateStore();
final exportService = ExportService();

class LessonsApp extends StatelessWidget {
  const LessonsApp({super.key, this.home = const HomeScreen()});

  final Widget home;

  static ThemeData _theme(Brightness b) => ThemeData(
    colorScheme: ColorScheme.fromSeed(
      seedColor: const Color(0xFF0B6B57),
      brightness: b,
    ),
  );

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'قوالب الدروس',
    debugShowCheckedModeBanner: false,
    // العربية دائماً، ومنها اتجاه الواجهة من اليمين لليسار.
    locale: const Locale('ar'),
    supportedLocales: const [Locale('ar')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    theme: _theme(Brightness.light),
    darkTheme: _theme(Brightness.dark),
    home: home,
  );
}
