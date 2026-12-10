import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateOtaCompatibility,
  isRuntimeMobileFile,
  parseFingerprintHash,
  resolveRuntimeVersion,
} from '../scripts/check-ota-compatibility.mjs';

const FINGERPRINT_HASH = '8e8c2ce7f7a61d9e4be5704ac20c2df649394314';

const VALID_APP_JSON = {
  expo: {
    version: '1.1.0',
    android: { package: 'com.tasknote.mobile', versionCode: 3 },
    runtimeVersion: { policy: 'fingerprint' },
    updates: { url: 'https://u.expo.dev/f2b1eb90-9185-4d0f-9ec2-2d85fe0cdbf4' },
    extra: { eas: { projectId: 'f2b1eb90-9185-4d0f-9ec2-2d85fe0cdbf4' } },
  },
};

const VALID_CLOUD_ENV = {
  EXPO_PUBLIC_APP_MODE: 'cloud',
  EXPO_PUBLIC_API_URL: 'https://x9ckg7yy75.execute-api.ap-southeast-2.amazonaws.com',
  EXPO_PUBLIC_AWS_REGION: 'ap-southeast-2',
  EXPO_PUBLIC_COGNITO_USER_POOL_ID: 'ap-southeast-2_S1ou6qre0',
  EXPO_PUBLIC_COGNITO_CLIENT_ID: '1ifqiab1hride5hcvtljqt4ofb',
};

const MATCHING_BUILD = {
  id: 'build-110-fingerprint',
  updateChannel: { name: 'production' },
  runtime: { version: FINGERPRINT_HASH },
  fingerprint: { hash: FINGERPRINT_HASH },
};

const OLD_PRE_EXPO_UI_BUILD = {
  id: '361a518e-73f5-4951-85cf-2d045a881c53',
  updateChannel: { name: 'production' },
  runtime: { version: '1.0.0' },
  fingerprint: { hash: '2221ddd7fb8ceacccbf12f871a0bd69b5a610a12' },
};

test('resolves fingerprint and appVersion policies and classifies runtime mobile files', () => {
  assert.equal(resolveRuntimeVersion(VALID_APP_JSON.expo, FINGERPRINT_HASH), FINGERPRINT_HASH);
  assert.equal(
    resolveRuntimeVersion({ version: '1.0.0', runtimeVersion: { policy: 'appVersion' } }),
    '1.0.0',
  );
  assert.equal(isRuntimeMobileFile('tasknote/mobile/app/(tabs)/index.tsx'), true);
  assert.equal(isRuntimeMobileFile('tasknote/mobile/components/task-schedule-fields.tsx'), true);
  assert.equal(isRuntimeMobileFile('tasknote/mobile/tests/local.test.ts'), false);
  assert.equal(isRuntimeMobileFile('tasknote/backend/handlers/tasks/index.ts'), false);
  assert.equal(isRuntimeMobileFile('tasknote/docs/EAS-UPDATE.md'), false);
  assert.equal(parseFingerprintHash('{"hash":"abc123"}'), 'abc123');
});

test('allows compatible JS update when a finished production APK matches runtimeVersion and fingerprint', () => {
  const result = evaluateOtaCompatibility({
    appJson: VALID_APP_JSON,
    env: VALID_CLOUD_ENV,
    eventName: 'push',
    changedFiles: ['tasknote/mobile/app/(tabs)/tasks.tsx'],
    finishedBuilds: [MATCHING_BUILD, OLD_PRE_EXPO_UI_BUILD],
    currentFingerprint: FINGERPRINT_HASH,
  });
  assert.equal(result.shouldPublish, true);
  assert.equal(result.nativeCompatible, 'true');
  assert.equal(result.runtimeVersion, FINGERPRINT_HASH);
  assert.equal(result.matchedBuildId, 'build-110-fingerprint');
});

test('skips OTA publish on push when only docs, backend, or test files changed', () => {
  const result = evaluateOtaCompatibility({
    appJson: VALID_APP_JSON,
    env: VALID_CLOUD_ENV,
    eventName: 'push',
    changedFiles: [
      'README.md',
      'tasknote/backend/services/tasks.ts',
      'tasknote/mobile/tests/local.test.ts',
    ],
    finishedBuilds: [MATCHING_BUILD],
    currentFingerprint: FINGERPRINT_HASH,
  });
  assert.equal(result.shouldPublish, false);
  assert.equal(result.nativeCompatible, 'skipped');
});

test('blocks automatic OTA publish when native runtime changes (e.g. @expo/ui added) with only an older APK', () => {
  const result = evaluateOtaCompatibility({
    appJson: VALID_APP_JSON,
    env: VALID_CLOUD_ENV,
    eventName: 'push',
    changedFiles: ['tasknote/mobile/package.json', 'tasknote/mobile/components/task-schedule-fields.tsx'],
    finishedBuilds: [OLD_PRE_EXPO_UI_BUILD],
    currentFingerprint: FINGERPRINT_HASH,
  });
  assert.equal(result.shouldPublish, false);
  assert.equal(result.nativeCompatible, 'false');
  assert.match(result.reason, /Native runtime mismatch/);
});

test('blocks automatic OTA publish even under appVersion policy when fingerprint drifts without a new APK', () => {
  const appVersionConfig = {
    expo: {
      ...VALID_APP_JSON.expo,
      version: '1.0.0',
      runtimeVersion: { policy: 'appVersion' },
    },
  };
  const result = evaluateOtaCompatibility({
    appJson: appVersionConfig,
    env: VALID_CLOUD_ENV,
    eventName: 'push',
    changedFiles: ['tasknote/mobile/package.json'],
    finishedBuilds: [OLD_PRE_EXPO_UI_BUILD],
    currentFingerprint: FINGERPRINT_HASH,
  });
  assert.equal(result.shouldPublish, false);
  assert.equal(result.nativeCompatible, 'false');
  assert.match(result.reason, /Native Android fingerprint changed/);
});

test('fails closed in CI when no finished APK or no native fingerprint is available', () => {
  const noBuilds = evaluateOtaCompatibility({
    appJson: VALID_APP_JSON,
    env: VALID_CLOUD_ENV,
    eventName: 'workflow_dispatch',
    finishedBuilds: [],
    currentFingerprint: FINGERPRINT_HASH,
  });
  assert.equal(noBuilds.shouldPublish, false);
  assert.match(noBuilds.reason, /Fail-closed: no finished Android APK/);

  const noFingerprint = evaluateOtaCompatibility({
    appJson: VALID_APP_JSON,
    env: VALID_CLOUD_ENV,
    eventName: 'push',
    changedFiles: ['tasknote/mobile/app/(tabs)/index.tsx'],
    finishedBuilds: [MATCHING_BUILD],
    currentFingerprint: '',
  });
  assert.equal(noFingerprint.shouldPublish, false);
  assert.match(noFingerprint.reason, /Fail-closed: Android native fingerprint/);
});

test('rejects OTA publish if cloud mode or required AWS config is missing', () => {
  assert.throws(
    () =>
      evaluateOtaCompatibility({
        appJson: VALID_APP_JSON,
        env: { EXPO_PUBLIC_APP_MODE: 'mock' },
        eventName: 'workflow_dispatch',
      }),
    /EXPO_PUBLIC_APP_MODE=cloud/,
  );
});
