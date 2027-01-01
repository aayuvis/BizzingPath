# The phone apps

The same site, packed into an iPhone and an Android app with Capacitor. App id `com.uprootersclub.app`.

- `./build.sh` builds the site for the apps and copies it into `android/` and `ios/`.
- `.github/workflows/apps.yml` runs that on GitHub, builds both apps, starts each on a pretend phone and keeps the pictures and the Android test file. Neither is signed for a store.
- `lib/native.ts` is the only place the site speaks to the phone: reminder, share sheet, and whether joining can be offered (not on Android).
- Nobody pays inside the apps. On the iPhone, joining opens the website; on Android, members only sign in. Read both stores' rules again before sending either app in.

**Before the stores:** the Apple and Google accounts, signing keys (kept out of this repository), and a new `versionCode` / `CURRENT_PROJECT_VERSION` for each upload.
