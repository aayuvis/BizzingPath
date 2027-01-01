#!/usr/bin/env bash
# Opens the test app on a pretend iPhone and takes pictures. Fails if the app has stopped.
set -uo pipefail
mkdir -p look; A=com.uprootersclub.app
ID=$(xcrun simctl list devices available -j | python3 -c 'import json,sys;d=json.load(sys.stdin)["devices"];print([x["udid"] for k in sorted(d) if "iOS" in k for x in d[k] if x["name"].startswith("iPhone")][-1])')
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" build/Build/Products/Debug-iphonesimulator/App.app || exit 1
xcrun simctl launch "$ID" $A || exit 1
sleep 25; xcrun simctl io "$ID" screenshot look/1-open.png
xcrun simctl spawn "$ID" log show --last 2m --predicate 'process == "App"' 2>/dev/null | tail -200 > look/log.txt
xcrun simctl spawn "$ID" launchctl list | grep -q "$A" || { echo "the app stopped"; exit 1; }
