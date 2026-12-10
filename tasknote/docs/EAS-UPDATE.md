# TaskNote — Expo EAS Update (OTA) & GitHub Actions Runbook

This guide explains how TaskNote delivers compatible over-the-air (OTA) JavaScript, styling, and asset updates to installed Android APKs using **Expo EAS Update** and **GitHub Actions** on free-tier plans, without modifying the deployed AWS backend (`tasknote-dev`, `ap-southeast-2`).

---

## 1. Configured OTA Architecture

| Setting | Value |
| --- | --- |
| Expo Project | `@mamarenee/tasknote` (`f2b1eb90-9185-4d0f-9ec2-2d85fe0cdbf4`) |
| Android Package | `com.tasknote.mobile` |
| Signing Keystore | EAS-managed remote Android keystore (`a4nR_dBvuv`) |
| `expo-updates` Version | `~58.0.23` (Expo SDK `58.1.2`, React Native `0.88.2`) |
| Update Endpoint (`app.json`) | `https://u.expo.dev/f2b1eb90-9185-4d0f-9ec2-2d85fe0cdbf4` |
| Runtime Version Policy (`app.json`) | `{ "policy": "fingerprint" }` (automatically derived from native dependencies & native config) |
| App Version / Build Code (`app.json`) | `1.1.0` / `versionCode 3` (includes `@expo/ui ~58.1.1` native Jetpack Compose date/reminder pickers + `expo-updates`) |
| Production Channel | `production` (`01a25d49-0318-71c6-a03e-d33a06d7d27d`) |
| Production Branch | `production` (`01a25d49-000b-7bb4-9e10-bb79949be4ec`) |
| EAS Server Environment (`production`) | `EXPO_PUBLIC_APP_MODE=cloud` + deployed `ap-southeast-2` API/Cognito public values |

### Why `runtimeVersion: { "policy": "fingerprint" }` Is Used

With `{ "policy": "fingerprint" }`, Expo computes a deterministic SHA-1 fingerprint of the native runtime (installed native modules such as `@expo/ui`, autolinking config, Expo SDK version, native permissions, icons, and plugins) and sets it as the build's `runtimeVersion`:

- **Compatible JS/UI/styling/logic changes** do **not** alter the native fingerprint → `runtimeVersion` remains identical → installed APKs automatically receive OTA updates.
- **Any native runtime change** (such as adding `@expo/ui` in commit `6ae023a`, adding a native permission, upgrading Expo SDK, or changing native config plugins) **automatically produces a new `runtimeVersion`** — even if someone forgets to bump `expo.version` or only increments `android.versionCode`.
- Older APKs cannot receive an incompatible native bundle, and a new EAS APK build (with a matching new `runtimeVersion` and bumped `version` + `versionCode`) is strictly required before OTA updates can target the new native runtime.

---

## 2. GitHub Actions Setup

The workflow lives at [`.github/workflows/eas-update.yml`](../../.github/workflows/eas-update.yml).

### Required Secret (`EXPO_TOKEN`)
1. Generate an Expo Robot or Personal Access Token at **https://expo.dev/settings/access-tokens** (under `@mamarenee`). Never commit it to Git or share it in chat.
2. Save it in GitHub at **Settings → Secrets and variables → Actions → Repository secrets** as **`EXPO_TOKEN`**.

### Recommended Branch Protection on `main`
To guarantee that only **approved** and **tested** changes trigger OTA publishing:
1. Open **Settings → Branches** (or **Rules → Rulesets**) for `main`.
2. Require a pull request with at least 1 approval before merging.
3. Require the **`Verify Backend & Mobile`** status check to pass before merging.

---

## 3. How Automatic Updates Work

| GitHub Event | `Verify Backend & Mobile` | `Publish Compatible EAS OTA Update` |
| --- | --- | --- |
| Pull Request to `main` | Runs backend tests/build, mobile TypeScript, unit & Jest UI tests, `expo install --check`, `check:release`, `check:ota`, and Android native fingerprint check | **Does not run** (PRs never publish OTA) |
| Merge / Push to `main` | Runs full verification suite first | Runs **only if `verify` passes**, runtime mobile files changed, AND `scripts/check-ota-compatibility.mjs` confirms an existing finished production Android APK matches both the current `runtimeVersion` and Android native fingerprint |
| Manual (`Actions → Run workflow`) | Runs full verification suite first | Runs the exact same **fail-closed** native compatibility check before publishing to the chosen channel (`production` or `preview`) and platform (`android` or `all`) |

### Fail-Closed Safety Guarantees
- **No Incompatible Native OTA Publishing:** `publish-ota` queries `eas build:list --platform android --profile <channel> --status finished --limit 10 --json` (failing loudly if EAS cannot be queried) and computes `npx expo-updates fingerprint:generate --platform android`. If no finished APK matches the current `runtimeVersion` and native fingerprint, publishing is **blocked/skipped** (there is no `force_publish` bypass).
- **Mock-Mode Rejection:** `app.config.ts`, `scripts/check-release.mjs`, and `scripts/check-ota-compatibility.mjs` fail closed unless `EXPO_PUBLIC_APP_MODE=cloud` and all four public AWS variables are set.
- **Free-Tier Quota Protection:** Pushes touching only docs, tests, or backend files automatically skip OTA publishing.

---

## 4. Publishing Updates Manually

### Option A — Via GitHub Actions UI (Recommended)
1. Go to **GitHub → Actions → TaskNote Verify & EAS OTA Update → Run workflow**.
2. Choose branch `main`, channel `production`, platform `android`, and an optional release message.
3. Click **Run workflow**. Tests and fail-closed native compatibility checks run before publishing. The job summary prints the published Update Group ID and copy-paste rollback command.

### Option B — From Local PowerShell (`tasknote/mobile`)
Ensure you are signed into Expo (`npx --yes eas-cli@latest whoami` → `mamarenee`), all tests pass, and a finished production APK already exists for the current native fingerprint:

```powershell
cd C:\Users\Nhico\.gemini\antigravity\scratch\TaskNotes\tasknote\mobile

# 1. Verify locally
$env:NODE_ENV='test'
npm run typecheck
npm test
npm run test:ui
npx expo install --check

# 2. Publish compatible production OTA update (cloud mode enforced)
$env:NODE_ENV='production'
$env:EXPO_PUBLIC_APP_MODE='cloud'
$env:EXPO_PUBLIC_API_URL='https://x9ckg7yy75.execute-api.ap-southeast-2.amazonaws.com'
$env:EXPO_PUBLIC_AWS_REGION='ap-southeast-2'
$env:EXPO_PUBLIC_COGNITO_USER_POOL_ID='ap-southeast-2_S1ou6qre0'
$env:EXPO_PUBLIC_COGNITO_CLIENT_ID='1ifqiab1hride5hcvtljqt4ofb'

npx --yes eas-cli@latest update `
  --channel production `
  --environment production `
  --platform android `
  --message "Describe your JS/UI change here" `
  --non-interactive
```

---

## 5. Testing an OTA Update on a Physical Android Device

Release APKs launch their currently cached bundle immediately while downloading newly published compatible OTA updates in the background.

1. Install the latest OTA-enabled production APK (`com.tasknote.mobile`) on the Android phone and verify AWS login, tasks, notes, calendar, and date/reminder pickers.
2. Publish a compatible JS/UI change to `main` (via PR merge or `workflow_dispatch`) and confirm GitHub Actions reports a published `Update group ID`.
3. **Cold Launch #1:** Completely swipe/force-close TaskNote from Android Recents, reopen it while online, and wait ~5–10 seconds for the update to download in the background.
4. **Cold Launch #2:** Completely force-close TaskNote again and reopen it. The downloaded OTA update is now active.

---

## 6. Inspecting & Rolling Back Releases

### Inspect Active Updates on `production`
```powershell
cd C:\Users\Nhico\.gemini\antigravity\scratch\TaskNotes\tasknote\mobile
npx --yes eas-cli@latest channel:view production
npx --yes eas-cli@latest update:list --branch production --limit 10
```

### Method 1 — Instant Rollback of the Latest Bad Update (Recommended)
Republishes the immediately preceding update for the same branch and runtime version (or rolls back to embedded if no prior update exists):

```powershell
npx --yes eas-cli@latest update:rollback <LATEST_BAD_GROUP_ID> `
  --platform android `
  --message "Rollback bad release <LATEST_BAD_GROUP_ID>" `
  --non-interactive
```

### Method 2 — Republish Any Specific Known-Good Update Group
Find a known-good `group` ID via `eas update:list --branch production` and run:

```powershell
npx --yes eas-cli@latest update:republish `
  --group <KNOWN_GOOD_GROUP_ID> `
  --platform android `
  --message "Republish known-good release <KNOWN_GOOD_GROUP_ID>" `
  --non-interactive
```

### Method 3 — Emergency Roll Back to the APK's Embedded Bundle
Reverts every installed APK matching `<RUNTIME_VERSION>` back to the JavaScript bundle compiled inside the APK:

```powershell
npx --yes eas-cli@latest update:roll-back-to-embedded `
  --channel production `
  --runtime-version <RUNTIME_VERSION> `
  --platform android `
  --message "Emergency rollback to embedded bundle" `
  --non-interactive
```

Devices pick up the rollback within up to two cold launches.

---

## 7. When OTA Works vs. When a New APK Build Is Required

| Change Type | Ships via OTA (`eas update`)? | Action Required |
| --- | --- | --- |
| React Native screens, components, hooks, styles, copy, JS bug fixes, API client logic | **Yes** | Merge approved PR to `main` (GitHub Actions verifies & publishes automatically) |
| Bundled JS/font/image assets supported by existing native modules | **Yes** | Merge approved PR to `main` |
| Adding/removing/upgrading native Expo/RN packages (e.g. `@expo/ui`, `expo-updates`, camera/biometrics) | **No** | Fingerprint `runtimeVersion` changes automatically; bump `expo.version` and `android.versionCode` in `app.json` and run `eas build --platform android --profile production` |
| Changing Expo SDK version, `app.json` native `plugins`, `android.permissions`, app icon, splash screen, or `updates.url` | **No** | Fingerprint `runtimeVersion` changes automatically; bump `expo.version` + `android.versionCode` and rebuild the APK |
| AWS backend / Lambda / SAM changes (`tasknote/backend`, `tasknote/infrastructure`) | **Separate** | Deploy via SAM only when explicitly authorized; mobile OTA is skipped if no mobile runtime files changed |
