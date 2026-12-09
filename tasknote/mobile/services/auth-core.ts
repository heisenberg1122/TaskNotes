import type { User, Session, AuthService } from '../types';
import { registerSchema, email as emailSchema, password as passwordSchema } from './validation';
export interface SecureStorage {
  getItemAsync(k: string): Promise<string | null>;
  setItemAsync(k: string, v: string): Promise<void>;
  deleteItemAsync(k: string): Promise<void>;
}
type Account = User & { salt: string; verifier: string; verified: boolean };
export class MockAuth implements AuthService {
  private session: Session | null = null;
  constructor(
    private secure: SecureStorage,
    private uuid: () => string,
    private hash: (s: string) => Promise<string>,
    development: boolean,
  ) {
    if (!development) throw Error('Mock authentication requires development mode.');
  }
  private async accounts(): Promise<Account[]> {
    return JSON.parse((await this.secure.getItemAsync('tasknote.dev.accounts')) ?? '[]');
  }
  private async save(a: Account[]) {
    await this.secure.setItemAsync('tasknote.dev.accounts', JSON.stringify(a));
  }
  async register(name: string, email: string, password: string) {
    const v = registerSchema.parse({ name, email, password });
    const a = await this.accounts();
    if (a.some((x) => x.email === v.email)) throw Error('This email is already registered.');
    const salt = this.uuid();
    a.push({
      userId: this.uuid(),
      name: v.name,
      email: v.email,
      salt,
      verifier: await this.hash(salt + v.password),
      verified: false,
    });
    await this.save(a);
  }
  async verify(email: string, code: string) {
    if (code !== '123456') throw Error('Development verification code is 123456.');
    const a = await this.accounts();
    const u = a.find((x) => x.email === emailSchema.parse(email));
    if (!u) throw Error('Account not found.');
    u.verified = true;
    await this.save(a);
  }
  async login(email: string, password: string) {
    const a = await this.accounts();
    const u = a.find((x) => x.email === emailSchema.parse(email));
    if (!u || u.verifier !== (await this.hash(u.salt + password)))
      throw Error('Email or password is incorrect.');
    if (!u.verified) {
      const error = new Error('Verify your email before signing in.');
      error.name = 'UserNotConfirmedException';
      throw error;
    }
    const { salt, verifier, verified, ...user } = u;
    this.session = {
      user,
      accessToken: 'development-session',
      expiresAt: Date.now() + 7 * 86400000,
    };
    await this.secure.setItemAsync('tasknote.dev.session', JSON.stringify(this.session));
    return this.session;
  }
  async restore() {
    const raw = await this.secure.getItemAsync('tasknote.dev.session');
    this.session = raw ? JSON.parse(raw) : null;
    if (this.session && this.session.expiresAt < Date.now()) {
      await this.logout();
      return null;
    }
    return this.session;
  }
  async forgot(email: string) {
    emailSchema.parse(email); /* Development code is displayed in the UI; no email is sent. */
  }
  async resend(email: string) {
    const normalized = emailSchema.parse(email);
    const account = (await this.accounts()).find((a) => a.email === normalized);
    if (!account) throw Error('Account not found. Check your email address.');
    if (account.verified) throw Error('This email is already verified. Return to sign in.');
  }
  async reset(email: string, code: string, password: string) {
    passwordSchema.parse(password);
    if (code !== '123456') throw Error('Development reset code is 123456.');
    const a = await this.accounts();
    const u = a.find((x) => x.email === emailSchema.parse(email));
    if (!u) throw Error('Account not found.');
    u.salt = this.uuid();
    u.verifier = await this.hash(u.salt + password);
    await this.save(a);
    await this.logout();
  }
  async logout() {
    this.session = null;
    await this.secure.deleteItemAsync('tasknote.dev.session');
  }
  async token() {
    if (!this.session) throw Error('Session expired. Sign in again.');
    return this.session.accessToken;
  }
}
