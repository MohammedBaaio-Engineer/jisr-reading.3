# صافي | SAFI AUDIO

Offline Android app that cleans, restores and edits recorded speech. Arabic first, with an English interface. Every step runs on the device; the app does not hold the internet permission.

دليل الاستخدام بالعربية: [`guide-ar.txt`](app/src/main/assets/guide-ar.txt)، ويظهر داخل التطبيق في الإعدادات.

## Build

Needs JDK 17 or newer (21 tested) and the Android SDK with platform 36, NDK 28.2.13676358 and CMake 3.31.6. Android Studio offers to install them when it opens this folder.

```sh
./gradlew :app:assembleRelease                 # arm64-v8a + armeabi-v7a, app/build/outputs/apk/release
./gradlew :app:assembleDebug -Pabis=x86_64     # for an emulator
```

To sign releases with your own key, put `keystore.properties` here (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`). Without it, the debug key is used. Android accepts an update only if it is signed with the same key as the installed version, so keep that file safe; it is ignored by git.

## Test

```sh
tools/host-engine.sh                                           # engine for this computer (Linux x86_64)
build/host/safi_tests app/src/main/assets/model                # signal-processing tests
./gradlew :app:testDebugUnitTest -PhostEngine=$PWD/build/host  # real app + real engine on the JVM
tools/emulator-tests.sh                                        # codecs, playback, recording, a 60-minute file, then the release build
```

Add `-Proborazzi.test.record=true` to the third command for screenshots in `app/build/shots`. CI runs all of these on Android 8, 11 and 15.

## Layout

| Path | Content |
| --- | --- |
| `engine/` | C++17 engine: analysis, restoration, DeepFilterNet3 inference, sample-accurate timeline, WAV/FLAC/Ogg/MP3 codecs, JNI |
| `app/…/engine` | Kotlin wrappers: import, export, playback, recording, model loading |
| `app/…/data` | Projects, edit lists, module definitions, settings |
| `app/…/ui` | Compose screens |
| `app/…/work` | Foreground service for long jobs |
| `app/src/main/assets/model` | DeepFilterNet3 ONNX files |

**How a project works.** Import decodes the file once into a private, never modified store. Applying the settings renders a second store of exactly the same length, so original and processed play from the same sample position. Edits are a list of clips over those stores; nothing is rewritten, and history holds up to 200 steps.

**Protecting speech.** Modules run in a fixed order and only when enabled. After a render the engine measures how much speech-band energy the noise and echo stages removed; if it exceeds a limit, it lowers the strength and renders again, and the app says so.

## Measured quality

Synthetic mixes of clean Arabic speech with real noise recordings, 32 s each. PESQ (wide band, 1 to 4.6) before and after AI cleaning:

| Noise | Before | After |
| --- | --- | --- |
| White, 15 dB | 1.27 | 3.07 |
| Pink, 10 dB | 1.11 | 2.51 |
| Fan, 10 dB | 1.37 | 2.91 |
| Vacuum cleaner, 8 dB | 1.08 | 2.35 |
| Rain, 10 dB | 1.07 | 2.16 |

Smart cleaning left an already clean recording practically untouched (PESQ 3.78, ESTOI 0.999). On a reverberant room it improved intelligibility from ESTOI 0.60 to 0.71, with PESQ only 1.27 to 1.57: strong echo is reduced, not removed. These are small tests, not a guarantee for every recording.

## Limits

- Words fully masked by noise cannot be recovered, and overlapping speakers are not separated.
- WAV, FLAC, Ogg, MP3, AAC/M4A, Opus and the AAC or Opus sound of MP4/MOV videos are decoded by the engine itself on several cores. WebM/MKV, AMR and fragmented MP4 fall back to Android's own codecs, which are slow on some phones and vary by device. AVI and WMV are not readable. AAC and M4A are written by the device's AAC encoder.
- Audio with more than two channels is mixed to stereo on import.
- The AI model needs about 2 GB of device memory. Older or 32-bit phones may run it slower than real time; the app measures the speed and shows it.
- "Voice identity" is protected by conservative settings and the speech check above, not by speaker recognition.

## Licences

Model and libraries, with full texts in [`licences.txt`](app/src/main/assets/licences.txt) (also shown in the app): DeepFilterNet3 (MIT/Apache-2.0), ONNX Runtime (MIT), LAME (LGPL, separate replaceable `libmp3lame.so`, source in `engine/third_party/lame`), libFLAC, libogg and libvorbis (BSD), minimp3 (CC0), Opus (BSD), Fraunhofer FDK AAC decoder (its own licence: free to redistribute with source, no patent licence included), IBM Plex Sans Arabic (OFL 1.1), AndroidX, Compose and Kotlin (Apache-2.0).
