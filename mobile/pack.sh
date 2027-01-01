#!/usr/bin/env bash
# Copies mobile/www into the projects: ./pack.sh [android|ios], both when nothing is said.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm ci
# Capacitor names a file's type from the address, so /lesson/IN-L0-0.3/ would open as a download on the iPhone. Name it from the file.
F=node_modules/@capacitor/ios/Sources/Capacitor/WebViewAssetHandler.swift
sed -i.bak 's/mimeTypeForExtension(pathExtension: url\.pathExtension)/mimeTypeForExtension(pathExtension: fileUrl.pathExtension)/' "$F" && rm "$F.bak"
grep -q 'pathExtension: fileUrl.pathExtension)' "$F" || { echo "Capacitor changed: look at $F" >&2; exit 1; }
npx cap sync "$@"
