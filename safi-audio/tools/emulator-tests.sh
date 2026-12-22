#!/usr/bin/env bash
# Runs the device tests, then drives the release build. Expects one emulator and an x86_64 build.
set -uo pipefail
cd "$(dirname "$0")/.."; mkdir -p build/device
A=app/build/outputs/apk
adb install -r "$A/debug/app-debug.apk" >/dev/null && adb install -r "$A/androidTest/debug/app-debug-androidTest.apk" >/dev/null || exit 1
adb logcat -c
adb shell am instrument -w com.safi.audio.test/androidx.test.runner.AndroidJUnitRunner | tee build/device/tests.txt
adb logcat -d -s SAFITEST:I | sed 's/^.*SAFITEST: //' | tee build/device/measurements.txt
adb logcat -d > build/device/logcat.txt
if ! grep -q '^OK (' build/device/tests.txt; then echo "== crash report"; adb logcat -d -b crash | tail -80; grep -B25 'F libc\|FATAL EXCEPTION\|CHECK(' build/device/logcat.txt | grep -v 'chatty\|GnssHAL\|wpa_' | tail -120; fi
adb uninstall com.safi.audio >/dev/null; adb install "$A/release/app-release.apk" >/dev/null || exit 1
adb logcat -c; python3 tools/release-smoke.py build/device; smoke=$?
grep -q '^OK (' build/device/tests.txt && [ $smoke = 0 ]
