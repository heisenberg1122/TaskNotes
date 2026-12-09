import type { ExpoConfig, ConfigContext } from 'expo/config';
export default ({ config }: ConfigContext): ExpoConfig => {
  if (process.env.NODE_ENV === 'production' && process.env.EXPO_PUBLIC_APP_MODE !== 'cloud')
    throw new Error('Production builds require EXPO_PUBLIC_APP_MODE=cloud.');
  if (process.env.NODE_ENV === 'production') {
    for (const key of [
      'EXPO_PUBLIC_API_URL',
      'EXPO_PUBLIC_AWS_REGION',
      'EXPO_PUBLIC_COGNITO_USER_POOL_ID',
      'EXPO_PUBLIC_COGNITO_CLIENT_ID',
    ])
      if (!process.env[key]) throw new Error(`Missing ${key}`);
  }
  return { ...config, name: 'TaskNote', slug: 'tasknote' };
};
