#!/usr/bin/env python3
"""Uses the installed release build like a person would: record, clean, apply, edit, open export. Usage: release-smoke.py [screenshot dir]"""
import re, subprocess, sys, time
out = sys.argv[1] if len(sys.argv) > 1 else "."
adb = lambda *a: subprocess.run(["adb", *a], capture_output=True).stdout
def ui():
    adb("shell", "uiautomator", "dump", "/sdcard/u.xml"); return adb("shell", "cat", "/sdcard/u.xml").decode("utf-8", "replace")
def find(text, xml): 
    for n in re.findall(r"<node[^>]*>", xml):
        if f'text="{text}"' in n or f'content-desc="{text}"' in n:
            x0, y0, x1, y1 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups()); return (x0 + x1) // 2, (y0 + y1) // 2
def wait(text, sec=60, scroll=False):
    end = time.time() + sec
    while time.time() < end:
        p = find(text, ui())
        if p: return p
        if not adb("shell", "pidof", "com.safi.audio").strip(): sys.exit(f"app is not running while waiting for {text}\n" + adb("logcat", "-d", "-b", "crash").decode()[-4000:])
        time.sleep(1)
    x = ui(); shot("failed")
    sys.exit(f"not found: {text}\non screen: {sorted(set(re.findall(r'(?:package|text)="([^"]+)"', x)))}\nfocus: " + "\n".join(l.strip() for l in adb("shell", "dumpsys", "window").decode().splitlines() if "mCurrentFocus" in l or "mFocusedApp" in l)
             + "\n" + "\n".join(l for l in adb("logcat", "-d").decode("utf-8", "replace").splitlines() if "ANR in" in l or "Displayed com.safi" in l or "not responding" in l or "FATAL" in l or "uiautomator" in l.lower())[-3000:])
def tap(text, sec=60): x, y = wait(text, sec); adb("shell", "input", "tap", str(x), str(y)); print("tapped", text, flush=True); time.sleep(1)
def shot(n): open(f"{out}/release-{n}.png", "wb").write(adb("exec-out", "screencap", "-p"))
adb("shell", "pm", "grant", "com.safi.audio", "android.permission.RECORD_AUDIO"); adb("shell", "pm", "grant", "com.safi.audio", "android.permission.POST_NOTIFICATIONS")
adb("shell", "am", "start", "-W", "-n", "com.safi.audio/.MainActivity")
wait("تسجيل جديد"); times = []
for _ in range(5):   # cold starts
    adb("shell", "am", "force-stop", "com.safi.audio"); r = adb("shell", "am", "start", "-W", "-n", "com.safi.audio/.MainActivity").decode(); times += re.findall(r"TotalTime: (\d+)", r); wait("تسجيل جديد")
print("cold starts, ms:", *times, flush=True)
tap("تسجيل جديد"); shot("home"); tap("بدء التسجيل"); time.sleep(6); shot("recording"); tap("إنهاء وحفظ")
tap("تنقية ذكية تلقائية"); wait("إنهاء المعاينة", 90); shot("preview"); tap("تطبيق على الملف"); tap("متابعة إلى التحرير", 120); wait("اقتصاص"); shot("editor"); tap("تصدير"); wait("اختيار المجلد والحفظ"); shot("export")
crash = adb("logcat", "-d", "-b", "crash").decode()
if "com.safi.audio" in crash: sys.exit(crash[-4000:])
print("release build: record, clean, apply, edit and export screens all work")
