# Called by name from C++.
-keep class com.safi.audio.engine.Native { *; }
-keep interface com.safi.audio.engine.NativeProgress { *; }
-keepclassmembers class * implements com.safi.audio.engine.NativeProgress { boolean onProgress(float); }
