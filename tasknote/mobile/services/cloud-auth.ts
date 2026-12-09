import type { AuthService, Session } from '../types';
import type { Config } from './config';
import type { SecureStorage } from './auth-core';
import { registerSchema, email as emailSchema, password as passwordSchema } from './validation';
type Tokens = { AccessToken: string; IdToken?: string; RefreshToken?: string; ExpiresIn: number };
export class SessionExpired extends Error {}
export class CognitoAuth implements AuthService {
  private session: Session | null = null;
  private refreshing: Promise<string> | null = null;
  constructor(
    private config: Config,
    private secure: SecureStorage,
  ) {}
  private async call(target: string, body: unknown): Promise<any> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(`https://cognito-idp.${this.config.region}.amazonaws.com/`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-amz-json-1.1',
          'x-amz-target': `AWSCognitoIdentityProviderService.${target}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = await r.json();
      if (!r.ok) {
        const name = String(data.__type ?? 'CognitoError')
          .split('#')
          .pop()!;
        const messages: Record<string, string> = {
          CodeMismatchException: 'That code is incorrect. Check your email and try again.',
          ExpiredCodeException: 'That code has expired. Request a new code below.',
          LimitExceededException: 'Too many attempts. Please wait before trying again.',
          TooManyRequestsException: 'Too many requests. Please wait before trying again.',
        };
        const err = new Error(messages[name] ?? data.message ?? 'Authentication failed.');
        err.name = name;
        throw err;
      }
      return data;
    } catch (e) {
      if ((e as Error).name === 'AbortError')
        throw Error('Authentication timed out. Check your connection.');
      throw e;
    } finally {
      clearTimeout(timeout);
    }
  }
  private async persist() {
    if (this.session)
      await this.secure.setItemAsync('tasknote.cloud.session', JSON.stringify(this.session));
  }
  async login(email: string, password: string) {
    const r = await this.call('InitiateAuth', {
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: this.config.clientId,
      AuthParameters: { USERNAME: emailSchema.parse(email), PASSWORD: password },
    });
    if (!r.AuthenticationResult)
      throw Error('This account needs an authentication challenge. Contact the AWS developer.');
    const t = r.AuthenticationResult as Tokens;
    const attrs = await this.call('GetUser', { AccessToken: t.AccessToken });
    const a = Object.fromEntries(attrs.UserAttributes.map((x: any) => [x.Name, x.Value]));
    if (!a.sub) throw Error('Cognito user identity is missing.');
    this.session = {
      user: { userId: a.sub, name: a.name ?? 'TaskNote user', email: a.email ?? email },
      accessToken: t.AccessToken,
      refreshToken: t.RefreshToken,
      expiresAt: Date.now() + t.ExpiresIn * 1000,
    };
    await this.persist();
    return this.session;
  }
  async register(name: string, email: string, password: string) {
    const v = registerSchema.parse({ name, email, password });
    await this.call('SignUp', {
      ClientId: this.config.clientId,
      Username: v.email,
      Password: v.password,
      UserAttributes: [
        { Name: 'email', Value: v.email },
        { Name: 'name', Value: v.name },
      ],
    });
  }
  async verify(email: string, code: string) {
    await this.call('ConfirmSignUp', {
      ClientId: this.config.clientId,
      Username: emailSchema.parse(email),
      ConfirmationCode: code,
    });
  }
  async forgot(email: string) {
    await this.call('ForgotPassword', {
      ClientId: this.config.clientId,
      Username: emailSchema.parse(email),
    });
  }
  async resend(email: string) {
    await this.call('ResendConfirmationCode', {
      ClientId: this.config.clientId,
      Username: emailSchema.parse(email),
    });
  }
  async reset(email: string, code: string, password: string) {
    passwordSchema.parse(password);
    await this.call('ConfirmForgotPassword', {
      ClientId: this.config.clientId,
      Username: emailSchema.parse(email),
      ConfirmationCode: code,
      Password: password,
    });
  }
  async restore() {
    const raw = await this.secure.getItemAsync('tasknote.cloud.session');
    this.session = raw ? JSON.parse(raw) : null;
    if (this.session)
      try {
        await this.token();
      } catch (e) {
        if (e instanceof SessionExpired) return null;
        throw e;
      }
    return this.session;
  }
  async token() {
    if (!this.session) throw new SessionExpired('Session expired. Sign in again.');
    if (this.session.expiresAt > Date.now() + 60000) return this.session.accessToken;
    if (this.refreshing) return this.refreshing;
    this.refreshing = this.refresh();
    try {
      return await this.refreshing;
    } finally {
      this.refreshing = null;
    }
  }
  private async refresh() {
    const s = this.session!;
    if (!s.refreshToken) {
      await this.clear();
      throw new SessionExpired('Session expired. Sign in again.');
    }
    try {
      const r = await this.call('InitiateAuth', {
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        ClientId: this.config.clientId,
        AuthParameters: { REFRESH_TOKEN: s.refreshToken },
      });
      if (this.session !== s) throw new SessionExpired('Session ended. Sign in again.');
      const t = r.AuthenticationResult as Tokens;
      this.session = {
        ...s,
        accessToken: t.AccessToken,
        expiresAt: Date.now() + t.ExpiresIn * 1000,
      };
      await this.persist();
      return t.AccessToken;
    } catch (e) {
      if (['NotAuthorizedException', 'UserNotFoundException'].includes((e as Error).name)) {
        await this.clear();
        throw new SessionExpired('Session expired. Sign in again.');
      }
      throw e;
    }
  }
  private async clear() {
    this.session = null;
    await this.secure.deleteItemAsync('tasknote.cloud.session');
  }
  async logout() {
    const token = this.session?.accessToken;
    await this.clear();
    if (token) await this.call('GlobalSignOut', { AccessToken: token });
  }
}
