const required = [
  'EXPO_PUBLIC_API_URL',
  'EXPO_PUBLIC_AWS_REGION',
  'EXPO_PUBLIC_COGNITO_USER_POOL_ID',
  'EXPO_PUBLIC_COGNITO_CLIENT_ID',
];
if (process.env.EXPO_PUBLIC_APP_MODE !== 'cloud' || required.some((k) => !process.env[k])) {
  console.error(
    'Release blocked: cloud mode and all four cloud configuration values are required.',
  );
  process.exit(1);
}
console.log(
  'Release configuration present. Run typecheck/tests and complete AWS integration/device testing before release.',
);
