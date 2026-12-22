#!/usr/bin/env bash
# Builds the engine, its tests and its JNI library for this computer into build/host.
set -euo pipefail
cd "$(dirname "$0")/.."
V=1.32.0; O=build/ort; mkdir -p "$O" build/host
R=https://repo1.maven.org/maven2/com/microsoft/onnxruntime
[ -f "$O/libonnxruntime.so.1" ] || {
  curl -fsSL -o "$O/ort.jar" "$R/onnxruntime/$V/onnxruntime-$V.jar"; curl -fsSL -o "$O/ort.aar" "$R/onnxruntime-android/$V/onnxruntime-android-$V.aar"
  unzip -qojd "$O" "$O/ort.jar" 'ai/onnxruntime/native/linux-x64/libonnxruntime.so'; unzip -qod "$O" "$O/ort.aar" 'headers/*'; ln -sf libonnxruntime.so "$O/libonnxruntime.so.1"; rm "$O"/ort.jar "$O"/ort.aar
}
cmake -S engine -B build/host -G Ninja -DORT_HEADERS="$PWD/$O/headers" -DORT_LIB="$PWD/$O/libonnxruntime.so" -DCMAKE_BUILD_RPATH="$PWD/$O"
cmake --build build/host
