import 'dart:io';
import 'dart:ui' as ui;

import 'package:ffmpeg_kit_flutter_new/ffmpeg_kit.dart';
import 'package:ffmpeg_kit_flutter_new/ffprobe_kit.dart';
import 'package:ffmpeg_kit_flutter_new/return_code.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

/// قراءات FFmpeg الخفيفة التي تحتاجها واجهة التحرير. كائن قابل للاستبدال حتى
/// تعمل اختبارات الشاشات دون مكتبة أصلية.
class MediaTools {
  const MediaTools();

  /// مدة الصوت في ملف صوتي أو فيديو، أو null إن لم يكن فيه صوت.
  Future<int?> soundDuration(String path) async {
    final session = await FFprobeKit.getMediaInformation(path);
    final info = session.getMediaInformation();
    if (info == null) return null;
    final audio = info.getStreams().where((s) => s.getType() == 'audio');
    if (audio.isEmpty) return null;
    final own = double.tryParse(
      audio.first.getStringProperty('duration') ?? '',
    );
    final seconds = own ?? double.tryParse(info.getDuration() ?? '');
    if (seconds == null || seconds <= 0) return null;
    return (seconds * 1000).round();
  }

  /// صورة مصغّرة عند [atMs]، أو null إن تعذّرت.
  Future<ui.Image?> thumbnail(String path, int atMs) => _picture('jpg', [
    '-ss',
    (atMs / 1000).toStringAsFixed(3),
    '-i',
    path,
    '-frames:v',
    '1',
    '-vf',
    'scale=-2:96',
  ]);

  /// رسم موجة الصوت كاملاً، أبيض على شفاف.
  Future<ui.Image?> waveform(String path) => _picture('png', [
    '-i',
    path,
    '-filter_complex',
    '[0:a:0]aformat=channel_layouts=mono:sample_rates=8000,'
        'showwavespic=s=2000x80:colors=white:scale=sqrt',
    '-frames:v',
    '1',
  ]);

  Future<ui.Image?> _picture(String ext, List<String> args) async {
    final dir = await getTemporaryDirectory();
    final out = File(
      p.join(dir.path, 'strip_${DateTime.now().microsecondsSinceEpoch}.$ext'),
    );
    try {
      final s = await FFmpegKit.executeWithArguments([
        '-y',
        ...args,
        '-update',
        '1',
        out.path,
      ]);
      if (!ReturnCode.isSuccess(await s.getReturnCode())) return null;
      if (!await out.exists()) return null;
      final codec = await ui.instantiateImageCodec(await out.readAsBytes());
      final frame = await codec.getNextFrame();
      codec.dispose();
      return frame.image;
    } catch (_) {
      return null; // الشريط يبقى بلا صور؛ لا يؤثر على التحرير.
    } finally {
      if (await out.exists()) await out.delete();
    }
  }
}
