export type Config = {
  mode: 'mock' | 'cloud';
  apiUrl: string;
  region: string;
  poolId: string;
  clientId: string;
};
export function validateConfig(
  v: Record<string, string | undefined>,
  development: boolean,
): Config {
  const mode = v.EXPO_PUBLIC_APP_MODE ?? (development ? 'mock' : 'cloud');
  if (mode !== 'mock' && mode !== 'cloud') throw Error('APP_MODE must be mock or cloud.');
  if (mode === 'mock' && !development)
    throw Error('Mock authentication is disabled in production.');
  const c: Config = {
    mode,
    apiUrl: v.EXPO_PUBLIC_API_URL ?? '',
    region: v.EXPO_PUBLIC_AWS_REGION ?? '',
    poolId: v.EXPO_PUBLIC_COGNITO_USER_POOL_ID ?? '',
    clientId: v.EXPO_PUBLIC_COGNITO_CLIENT_ID ?? '',
  };
  if (mode === 'cloud') {
    if (
      !/^https:\/\/[^\s/?#]+(?:\/[^\s?#]*)?$/.test(c.apiUrl) ||
      !/^[a-z]{2}(?:-[a-z]+)+-\d+$/.test(c.region) ||
      !c.poolId.startsWith(c.region + '_') ||
      !/^[a-zA-Z0-9]{10,128}$/.test(c.clientId)
    )
      throw Error(
        'Cloud configuration is incomplete or invalid. Ask the AWS developer for API URL, region, pool ID and public client ID.',
      );
  }
  return c;
}
export function readConfig() {
  return validateConfig(
    {
      EXPO_PUBLIC_APP_MODE: process.env.EXPO_PUBLIC_APP_MODE,
      EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
      EXPO_PUBLIC_AWS_REGION: process.env.EXPO_PUBLIC_AWS_REGION,
      EXPO_PUBLIC_COGNITO_USER_POOL_ID: process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID,
      EXPO_PUBLIC_COGNITO_CLIENT_ID: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
    },
    __DEV__,
  );
}
