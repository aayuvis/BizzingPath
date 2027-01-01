#!/usr/bin/env bash
# The phone apps: builds the site with the phone's parts on, packs it into mobile/www and copies it into both projects.
# Films and recordings stay on the web; the rest is inside the app. Android Studio, Xcode or .github/workflows/apps.yml do the rest.
set -euo pipefail
cd "$(dirname "$0")/.."
export NEXT_PUBLIC_APP=1 BASE_PATH="" ADMIN_BUILD=0
export NEXT_PUBLIC_BUILD_ID="app-$(git rev-parse --short HEAD)"
export NEXT_PUBLIC_MEMBERS_URL="${NEXT_PUBLIC_MEMBERS_URL-https://uprooters-members.bizzing.workers.dev}" NEXT_PUBLIC_MEMBERS_TRIAL=0
rm -rf out mobile/www
npm run build
[ -d out/admin ] && { echo "the admin browser is in the build" >&2; exit 1; }
mkdir mobile/www
tar -C out --exclude='*.mp3' --exclude='*.mp4' --exclude='./members' --exclude='./sitemap.xml' --exclude='./robots.txt' --exclude='./llms.txt' -cf - . | tar -C mobile/www -xf -
rm -rf out   # an app build must never be published as the site
mobile/pack.sh
du -sh mobile/www
