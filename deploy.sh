#!/usr/bin/env bash
# deploy.sh — build Uprooters Club as a static site and publish it to gh-pages,
# served at https://uprootersclub.com/ (the old aayuvis.github.io/BizzingPath/ links are sent there by GitHub).
#
#   ./deploy.sh          build and deploy (commit and push first; tests are run by the chat before every commit)
#   ./deploy.sh --test   run unit tests and the content check first
#   ./deploy.sh --dry    build only, list what would be published
#
# The content browser (admin) is never built here: the site is public.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'git -C "$ROOT" worktree remove --force "$WORK" 2>/dev/null || true; rm -rf "$WORK"' EXIT
cd "$ROOT"

if [ -n "$(git status --porcelain -- app components lib content public scripts next.config.ts package.json)" ]; then
  echo "REFUSING TO DEPLOY: uncommitted app changes. Commit and push first." >&2; exit 1
fi
SHA="$(git rev-parse HEAD)"
if ! git branch -r --contains "$SHA" | grep -q .; then
  echo "REFUSING TO DEPLOY: $SHA is not on GitHub. Push first." >&2; exit 1
fi
if [ "${1:-}" = "--test" ]; then npx vitest run && npm run content:check; fi

rm -rf out
# A build id per deploy: the live page offers a reload when it changes (UpdateBanner).
export NEXT_PUBLIC_BUILD_ID="${SHA:0:7}-$(date +%s)"
# The site lives at the root of our own domain (DNS at GoDaddy points at GitHub Pages; the CNAME file claims it).
# DOMAIN= ./deploy.sh goes back to the old address, /BizzingPath.
DOMAIN="${DOMAIN-uprootersclub.com}"
# Login and payment. Open to everyone since 29 Dec 2026. TRIAL=1 hides them again: only a device that opened /join/?try=1 sees them.
export NEXT_PUBLIC_MEMBERS_URL="${NEXT_PUBLIC_MEMBERS_URL-https://uprooters-members.bizzing.workers.dev}"
export NEXT_PUBLIC_MEMBERS_TRIAL="${NEXT_PUBLIC_MEMBERS_TRIAL-0}"
# Films and cartoons come from Cloudflare R2 (server/members/media.ts). NEXT_PUBLIC_MEDIA_URL= ./deploy.sh plays the site's own again.
export NEXT_PUBLIC_MEDIA_URL="${NEXT_PUBLIC_MEDIA_URL-https://uprooters-members.bizzing.workers.dev/media}"
if [ -n "${DOMAIN:-}" ]; then BASE_PATH="" ADMIN_BUILD=0 npm run build; echo "$DOMAIN" > out/CNAME
else BASE_PATH=/BizzingPath ADMIN_BUILD=0 npm run build; fi
[ -d out/admin ] && { echo "REFUSING TO DEPLOY: the admin browser is in the build." >&2; exit 1; }
# The films are handed out from R2, so the site doesn't carry them too. Only the ones the server knows are left out.
if [ -n "$NEXT_PUBLIC_MEDIA_URL" ]; then node -e 'let n=0;for(const f of Object.keys(require("./data/watch/media.json"))){require("fs").rmSync("out/"+f,{force:true});n++}console.log("left out",n,"films, on R2")'; fi
touch out/.nojekyll   # Jekyll would drop _next/

if [ "${1:-}" = "--dry" ]; then echo "would publish:"; find out -type f | sed "s|out/|  |"; exit 0; fi

git fetch origin gh-pages --quiet 2>/dev/null || true
if git show-ref --verify --quiet refs/remotes/origin/gh-pages; then
  git worktree add --quiet "$WORK" origin/gh-pages
  git -C "$WORK" checkout --quiet -B gh-pages
else
  git worktree add --quiet --detach "$WORK"
  git -C "$WORK" checkout --quiet --orphan gh-pages
fi
find "$WORK" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r out/. "$WORK"/

cd "$WORK"
git add -A
WANT=$(find "$ROOT/out" -type f | wc -l); GOT=$(git ls-files --cached | wc -l)
if [ "$WANT" -ne "$GOT" ]; then echo "REFUSING TO DEPLOY: built $WANT files, staged $GOT." >&2; exit 1; fi
echo "staged $GOT/$WANT files"
git -c user.name="$(git -C "$ROOT" log -1 --format=%an)" -c user.email="$(git -C "$ROOT" log -1 --format=%ae)" \
  commit --quiet -m "Built from $SHA" || echo "nothing changed"
for i in 1 2 3 4; do git push --quiet origin gh-pages && break; sleep $((i * 2)); done
echo "live in a minute: https://${DOMAIN:-aayuvis.github.io/BizzingPath}/"
