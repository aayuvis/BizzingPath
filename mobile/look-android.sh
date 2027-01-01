#!/usr/bin/env bash
# Opens the test app on the pretend phone and takes pictures. Fails if the app has stopped.
set -uo pipefail
mkdir -p look; A=com.uprootersclub.app
adb install -r mobile/android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c; adb shell am start -W -n $A/.MainActivity
sleep 25; adb exec-out screencap -p > look/1-open.png
adb shell input swipe 500 1700 500 600; sleep 3; adb exec-out screencap -p > look/2-down.png
adb logcat -d | grep -iE "Capacitor|chromium|AndroidRuntime" | tail -200 > look/log.txt
adb shell pidof $A || { echo "the app stopped"; exit 1; }
