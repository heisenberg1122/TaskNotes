import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED_CLOUD_ENV = [
  'EXPO_PUBLIC_API_URL',
  'EXPO_PUBLIC_AWS_REGION',
  'EXPO_PUBLIC_COGNITO_USER_POOL_ID',
  'EXPO_PUBLIC_COGNITO_CLIENT_ID',
];

const RUNTIME_MOBILE_PREFIXES = [
  'tasknote/mobile/app/',
  'tasknote/mobile/assets/',
  'tasknote/mobile/components/',
  'tasknote/mobile/hooks/',
  'tasknote/mobile/services/',
  'tasknote/mobile/theme/',
  'tasknote/mobile/types/',
];

const RUNTIME_MOBILE_FILES = new Set([
  'tasknote/mobile/app.json',
  'tasknote/mobile/app.config.ts',
  'tasknote/mobile/package.json',
  'tasknote/mobile/package-lock.json',
  'tasknote/mobile/eas.json',
]);

/**
 * @param {Record<string, any>} expoConfig
 * @param {string} [currentFingerprint]
 */
export function resolveRuntimeVersion(expoConfig, currentFingerprint = '') {
  const rv = expoConfig?.runtimeVersion;
  if (typeof rv === 'string' && rv.trim().length > 0) return rv.trim();
  if (rv && typeof rv === 'object') {
    if (rv.policy === 'fingerprint') {
      return currentFingerprint ? currentFingerprint.trim() : 'policy:fingerprint';
    }
    if (rv.policy === 'appVersion') {
      return typeof expoConfig?.version === 'string' ? expoConfig.version.trim() : '';
    }
  }
  return '';
}

/** @param {string} filePath */
export function isRuntimeMobileFile(filePath) {
  const normalized = filePath.replace(/\\/g, '/').trim();
  if (!normalized) return false;
  if (RUNTIME_MOBILE_FILES.has(normalized)) return true;
  return RUNTIME_MOBILE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/** @param {string} raw */
export function parseFingerprintHash(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    return typeof parsed?.hash === 'string' ? parsed.hash.trim() : '';
  }
  return trimmed;
}

/**
 * @typedef {{
 *   id?: string,
 *   status?: string,
 *   channel?: string,
 *   updateChannel?: { name?: string },
 *   runtimeVersion?: string,
 *   runtime?: { version?: string },
 *   fingerprint?: { hash?: string },
 * }} EasBuildRecord
 */

/**
 * @param {EasBuildRecord[] | EasBuildRecord | null | undefined} input
 * @returns {EasBuildRecord[]}
 */
function normalizeBuilds(input) {
  if (!input) return [];
  return Array.isArray(input) ? input.filter(Boolean) : [input];
}

/**
 * @param {{
 *   appJson: { expo?: Record<string, any> },
 *   env?: Record<string, string | undefined>,
 *   eventName?: string,
 *   changedFiles?: string[],
 *   latestBuild?: EasBuildRecord | null,
 *   finishedBuilds?: EasBuildRecord[] | null,
 *   currentFingerprint?: string,
 *   targetChannel?: string,
 * }} params
 */
export function evaluateOtaCompatibility({
  appJson,
  env = process.env,
  eventName = 'local',
  changedFiles = [],
  latestBuild = null,
  finishedBuilds = null,
  currentFingerprint = '',
  targetChannel = 'production',
}) {
  const expo = appJson?.expo ?? {};
  const projectId = expo?.extra?.eas?.projectId ?? '';
  const updatesUrl = expo?.updates?.url ?? '';
  const androidPackage = expo?.android?.package ?? '';
  const rvConfig = expo?.runtimeVersion;
  const runtimePolicy =
    typeof rvConfig === 'object' && rvConfig !== null && typeof rvConfig.policy === 'string'
      ? rvConfig.policy
      : typeof rvConfig === 'string'
        ? 'explicit'
        : '';
  const runtimeVersion = resolveRuntimeVersion(expo, currentFingerprint);
  const isCiPublish = eventName === 'push' || eventName === 'workflow_dispatch';

  if (!projectId) {
    throw new Error('OTA check failed: expo.extra.eas.projectId is missing in app.json.');
  }
  if (!updatesUrl || updatesUrl !== `https://u.expo.dev/${projectId}`) {
    throw new Error(
      `OTA check failed: expo.updates.url must be "https://u.expo.dev/${projectId}" (got "${updatesUrl}").`,
    );
  }
  if (!runtimePolicy || !runtimeVersion) {
    throw new Error('OTA check failed: expo.runtimeVersion could not be resolved from app.json.');
  }
  if (androidPackage !== 'com.tasknote.mobile') {
    throw new Error(
      `OTA check failed: expected Android package "com.tasknote.mobile" (got "${androidPackage}").`,
    );
  }
  if (env.EXPO_PUBLIC_APP_MODE !== 'cloud' || REQUIRED_CLOUD_ENV.some((k) => !env[k])) {
    throw new Error(
      'OTA check failed: EXPO_PUBLIC_APP_MODE=cloud and all four AWS EXPO_PUBLIC_* variables are required.',
    );
  }

  const mobileChanged = changedFiles.filter(isRuntimeMobileFile);
  if (eventName === 'push' && changedFiles.length > 0 && mobileChanged.length === 0) {
    return {
      shouldPublish: false,
      nativeCompatible: 'skipped',
      runtimePolicy,
      runtimeVersion,
      reason: 'No runtime mobile files changed in this push; skipping OTA update.',
    };
  }

  const builds = normalizeBuilds(finishedBuilds ?? latestBuild);

  if (isCiPublish) {
    if (!currentFingerprint) {
      return {
        shouldPublish: false,
        nativeCompatible: 'false',
        runtimePolicy,
        runtimeVersion,
        reason:
          'Fail-closed: Android native fingerprint could not be computed. Refusing to publish OTA without verifying native compatibility.',
      };
    }
    if (builds.length === 0) {
      return {
        shouldPublish: false,
        nativeCompatible: 'false',
        runtimePolicy,
        runtimeVersion,
        reason: `Fail-closed: no finished Android APK found for channel "${targetChannel}". Build an OTA-enabled APK via EAS Build before publishing updates.`,
      };
    }
  }

  if (builds.length > 0) {
    const channelBuilds = builds.filter((b) => {
      const ch = b.updateChannel?.name ?? b.channel ?? '';
      return !ch || ch === targetChannel;
    });

    if (channelBuilds.length === 0) {
      const seenChannel = builds[0]?.updateChannel?.name ?? builds[0]?.channel ?? 'unknown';
      return {
        shouldPublish: false,
        nativeCompatible: 'false',
        runtimePolicy,
        runtimeVersion,
        reason: `No finished Android APK targets channel "${targetChannel}" (latest build targets "${seenChannel}"). Rebuild the APK for channel "${targetChannel}" first.`,
      };
    }

    const matchingBuild = channelBuilds.find((b) => {
      const buildRuntime = b.runtime?.version ?? b.runtimeVersion ?? '';
      const buildFingerprint = b.fingerprint?.hash ?? '';
      if (!buildRuntime || buildRuntime !== runtimeVersion) return false;
      if (isCiPublish && !buildFingerprint) return false;
      if (buildFingerprint && currentFingerprint && buildFingerprint !== currentFingerprint) {
        return false;
      }
      return true;
    });

    if (matchingBuild) {
      return {
        shouldPublish: true,
        nativeCompatible: 'true',
        runtimePolicy,
        runtimeVersion,
        matchedBuildId: matchingBuild.id ?? '',
        reason: `Compatible OTA update verified against finished APK ${matchingBuild.id ?? '(unknown)'} on channel "${targetChannel}" (runtimeVersion "${runtimeVersion}", fingerprint ${currentFingerprint ? currentFingerprint.slice(0, 12) : 'n/a'}).`,
      };
    }

    const latest = channelBuilds[0];
    const latestRuntime = latest?.runtime?.version ?? latest?.runtimeVersion ?? 'none';
    const latestFingerprint = latest?.fingerprint?.hash ?? 'none';

    if (latestRuntime === 'none') {
      return {
        shouldPublish: false,
        nativeCompatible: 'false',
        runtimePolicy,
        runtimeVersion,
        reason:
          'Latest finished production Android APK was built without expo-updates (no runtimeVersion). Rebuild the APK with OTA enabled first.',
      };
    }

    if (latestRuntime !== runtimeVersion) {
      return {
        shouldPublish: false,
        nativeCompatible: 'false',
        runtimePolicy,
        runtimeVersion,
        reason: `Native runtime mismatch: current runtimeVersion (${runtimeVersion}) does not match any finished "${targetChannel}" Android APK (latest APK runtimeVersion: ${latestRuntime}, fingerprint: ${latestFingerprint.slice(0, 12)}). Build a new APK via EAS Build before publishing OTA updates.`,
      };
    }

    return {
      shouldPublish: false,
      nativeCompatible: 'false',
      runtimePolicy,
      runtimeVersion,
      reason: `Native Android fingerprint changed (${latestFingerprint.slice(0, 12)} -> ${currentFingerprint.slice(0, 12)}) without a matching finished APK. A new runtime version and EAS APK build are required instead of OTA.`,
    };
  }

  return {
    shouldPublish: true,
    nativeCompatible: 'config-only',
    runtimePolicy,
    runtimeVersion,
    reason: `Static OTA configuration and AWS cloud environment verified (policy: ${runtimePolicy}, runtimeVersion: ${runtimeVersion}).`,
  };
}

function runCli() {
  const scriptDir = resolve(fileURLToPath(new URL('.', import.meta.url)));
  const appJsonPath = resolve(scriptDir, '..', 'app.json');
  const appJson = JSON.parse(readFileSync(appJsonPath, 'utf8'));

  const changedFiles = (process.env.CHANGED_FILES ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let finishedBuilds = null;
  if (process.env.LATEST_BUILD_JSON?.trim()) {
    const parsed = JSON.parse(process.env.LATEST_BUILD_JSON);
    finishedBuilds = Array.isArray(parsed) ? parsed : [parsed];
  }

  const currentFingerprint = parseFingerprintHash(process.env.CURRENT_FINGERPRINT ?? '');
  const result = evaluateOtaCompatibility({
    appJson,
    env: process.env,
    eventName: process.env.EVENT_NAME ?? 'local',
    changedFiles,
    finishedBuilds,
    currentFingerprint,
    targetChannel: process.env.TARGET_CHANNEL ?? 'production',
  });

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      [
        `should_publish=${result.shouldPublish ? 'true' : 'false'}`,
        `native_compatible=${result.nativeCompatible}`,
        `runtime_version=${result.runtimeVersion}`,
        `matched_build_id=${result.matchedBuildId ?? ''}`,
        `reason=${result.reason.replace(/\r?\n/g, ' ')}`,
      ].join('\n') + '\n',
    );
  }

  console.log(JSON.stringify(result, null, 2));
}

const isDirectExecution =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isDirectExecution) {
  runCli();
}
