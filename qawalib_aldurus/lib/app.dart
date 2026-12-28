import 'package:material_ui/material_ui.dart';

import 'screens/home_screen.dart';
import 'services/export_service.dart';
import 'services/media_tools.dart';
import 'services/template_store.dart';
import 'theme.dart';

final templateStore = TemplateStore();
final exportService = ExportService();
MediaTools mediaTools = const MediaTools();

class LessonsApp extends StatelessWidget {
  const LessonsApp({super.key, this.home = const HomeScreen()});

  final Widget home;

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'قوالب الدروس',
    debugShowCheckedModeBanner: false,
    // العربية دائماً، ومنها اتجاه الواجهة من اليمين لليسار.
    locale: const Locale('ar'),
    supportedLocales: const [Locale('ar')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    theme: appTheme(),
    home: home,
  );
}
