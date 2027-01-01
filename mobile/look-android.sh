#!/usr/bin/env bash
# Opens the test app on the pretend phone, walks through the tabs and takes pictures. Fails if the app has stopped.
set -uo pipefail
mkdir -p look; A=com.uprootersclub.app
adb install -r mobile/android/app/build/outputs/apk/debug/app-debug.apk || exit 1
# The pretend phone is slow, and says so over our screens when its own home screen hangs. Ours stopping or hanging is checked at the end.
adb shell settings put global hide_error_dialogs 1
shot() { sleep "$2"; adb exec-out screencap -p > "look/$1.png"; }
# Taps what it says on the screen, found the way a screen reader finds it.
tap() {
  local at
  for _ in 1 2 3; do
    adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml look/u.xml >/dev/null 2>&1
    at=$(python3 -c 'import re,sys
for n in re.findall("<node [^>]*>", open("look/u.xml", encoding="utf8").read()):
  t=re.search(r" text=\"([^\"]*)\"", n); d=re.search("content-desc=\"([^\"]*)\"", n)
  if sys.argv[1].lower() in ((t and t[1] or "").lower(), (d and d[1] or "").lower()):
    a,b,c,e=map(int,re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups()); print((a+c)//2,(b+e)//2); break' "$1")
    [ -n "$at" ] && { adb shell input tap $at; return 0; }
    sleep 3
  done
  echo "not on the screen: $1"; MISSED=1
}
MISSED=0
adb logcat -c; adb shell am start -W -n $A/.MainActivity
shot 1-open 20
tap Skip; shot 2-today 6
tap Library; shot 3-library 5
tap Speak; shot 4-speak 5
tap Me; shot 5-me 5
rm -f look/u.xml
adb logcat -d | grep -iE "Capacitor|chromium|AndroidRuntime" | tail -300 > look/log.txt
adb logcat -d | grep -E "ANR in $A|FATAL EXCEPTION" -A3 | grep "$A" && { echo "the app hung or crashed"; exit 1; }
adb shell pidof $A || { echo "the app stopped"; exit 1; }
exit $MISSED
