import { z } from 'zod';
import {
  EnvironmentInjector,
  Injectable,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { PostgrestError, Session, User } from '@supabase/supabase-js';
import { SUPABASE_CLIENT, SUPABASE_CONFIG } from './supabase';
import { ensureDefaultCategoriesForUser } from './default-categories';
import { DEFAULT_LANGUAGE } from '../i18n/languages';
import { logError } from './logger';
import { safeAuthReturnUrl } from './auth-return-url';
import { LEGAL_VERSION } from '../pages/legal/legal-content.generated';

const DEFAULT_CURRENCY_ID = 1;

// Covers the time between checking an email link and applying it.
const LINK_TOKEN_EXPIRY_MARGIN_SECONDS = 60;

interface AuthState {
  session: Session | null;
  loading: boolean;
}

export interface SignInPayload {
  email: string;
  password: string;
  captchaToken?: string | null;
}

export interface SignUpPayload {
  email: string;
  password: string;
  username: string;
  fullName: string;
  timezone: string;
  language?: string;
  defaultCurrencyId?: number;
  avatarUrl?: string | null;
  adultConfirmed: boolean;
  termsAccepted: boolean;
  captchaToken?: string | null;
}

export interface AuthResult {
  user?: User;
  error?: string;
}

export interface SignUpResult extends AuthResult {
  confirmationRequired?: boolean;
}

export interface EmailConfirmationResult {
  error?: 'invalid_or_expired';
}

export interface PasswordRecoveryResult {
  error?: string;
}

export interface AccountDeletionResult {
  error?: string;
}

/**
 * Keeps Supabase authentication state in sync with Angular signals so UI and routing
 * can react without relying on zones.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService implements OnDestroy {
  private readonly supabase = inject(SUPABASE_CLIENT);
  private readonly supabaseConfig = inject(SUPABASE_CONFIG);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly defaultCategorySeeds = new Map<string, Promise<void>>();

  private readonly state = signal<AuthState>({
    session: null,
    loading: true,
  });

  readonly authState = computed(() => this.state());
  readonly session = computed(() => this.authState().session);
  readonly loading = computed(() => this.authState().loading);
  readonly isAuthenticated = computed(() => !!this.session());

  private readonly subscription = this.supabase.auth.onAuthStateChange(
    (event, session) => {
      this.runInContext(() => {
        this.state.set({
          session: session ?? null,
          loading: false,
        });
      });

      if (session && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) {
        void this.seedDefaultCategories(session);
      }
    }
  ).data.subscription;

  constructor() {
    this.syncInitialSession();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  async signInWithPassword(payload: SignInPayload): Promise<AuthResult> {
    try {
      const { error, data } = await this.supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
        options: { captchaToken: payload.captchaToken ?? undefined },
      });

      if (error) {
        return { error: error.message };
      }

      return { user: data.user };
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  async requestPasswordReset(
    email: string,
    captchaToken?: string | null
  ): Promise<PasswordRecoveryResult> {
    try {
      const redirectTo = this.resolveAuthRedirectUrl('/reset-password');

      const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
        captchaToken: captchaToken ?? undefined,
      });

      if (error) {
        return { error: error.message };
      }

      return {};
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  // Returns the signed-in email when applying the credentials in this email link
  // would replace the current session with a different (or unknown) account.
  // Credentials are checked in the order the confirmation and recovery flows
  // apply them; only an account verified by Supabase Auth skips the prompt.
  async accountSwitchFromUrl(url: string): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    const current = data.session?.user;

    if (!current) {
      return null;
    }

    const params = authUrlParams(url);

    if (params.has('code')) {
      return current.email ?? '';
    }

    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (accessToken && refreshToken) {
      return (await this.linkSessionUserId(accessToken)) === current.id
        ? null
        : current.email ?? '';
    }

    return params.has('access_token') || params.has('token_hash')
      ? current.email ?? ''
      : null;
  }

  // The account setSession() would sign in with this link access token, as
  // verified by Supabase Auth, or null when it cannot be verified in advance.
  // setSession() uses the access token only while it is unexpired; otherwise
  // it redeems the refresh token, whose account is unknown until then.
  private async linkSessionUserId(
    accessToken: string
  ): Promise<string | null> {
    const expiresAt = tokenExpiry(accessToken);

    if (
      expiresAt === null ||
      expiresAt <= Date.now() / 1000 + LINK_TOKEN_EXPIRY_MARGIN_SECONDS
    ) {
      return null;
    }

    // A plain request rather than auth.getUser(jwt): the client drops the
    // signed-in session when the server answers that a token's session is gone.
    try {
      const { url, anonKey } = this.supabaseConfig;
      const baseUrl = url.endsWith('/') ? url : `${url}/`;

      const response = await fetch(new URL('auth/v1/user', baseUrl).href, {
        headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        return null;
      }

      const user = z
        .object({ id: z.string() })
        .safeParse(await response.json());

      return user.success ? user.data.id : null;
    } catch {
      return null;
    }
  }

  async signOutLocally(): Promise<void> {
    await this.supabase.auth.signOut({ scope: 'local' });
    this.runInContext(() => {
      this.state.set({ session: null, loading: false });
    });
  }

  async establishPasswordRecoverySession(
    url: string
  ): Promise<PasswordRecoveryResult> {
    try {
      const params = authUrlParams(url);
      const code = params.get('code');

      if (code) {
        const { error } = await this.supabase.auth.exchangeCodeForSession(code);

        return error ? { error: error.message } : {};
      }

      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');

      if (accessToken && refreshToken) {
        const { error } = await this.supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        return error ? { error: error.message } : {};
      }

      const tokenHash = params.get('token_hash');

      if (tokenHash) {
        const { error } = await this.supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'recovery',
        });

        return error ? { error: error.message } : {};
      }

      const { data, error } = await this.supabase.auth.getSession();

      if (error) {
        return { error: error.message };
      }

      return data.session
        ? {}
        : { error: 'Password reset link is missing or has expired.' };
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  async updatePassword(password: string): Promise<PasswordRecoveryResult> {
    try {
      const { error } = await this.supabase.auth.updateUser({ password });

      if (error) {
        return { error: error.message };
      }

      return {};
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
    captchaToken?: string | null
  ): Promise<PasswordRecoveryResult> {
    const email = this.session()?.user.email;

    if (!email) {
      return {
        error: 'You need to sign in again before changing your password.',
      };
    }

    const reauthResult = await this.signInWithPassword({
      email,
      password: currentPassword,
      captchaToken,
    });

    if (reauthResult.error) {
      return { error: 'Current password is incorrect.' };
    }

    return this.updatePassword(newPassword);
  }

  async deleteAccount(password: string): Promise<AccountDeletionResult> {
    try {
      const { error } = await this.supabase.functions.invoke('delete-account', {
        body: { password },
      });

      if (error) {
        return { error: await this.accountDeletionError(error) };
      }

      await this.supabase.auth.signOut({ scope: 'local' });
      this.runInContext(() => {
        this.state.set({
          session: null,
          loading: false,
        });
      });

      return {};
    } catch (error) {
      return { error: await this.accountDeletionError(error) };
    }
  }

  async signUp(
    payload: SignUpPayload,
    returnUrl?: string | null
  ): Promise<SignUpResult> {
    if (!payload.adultConfirmed || !payload.termsAccepted) {
      return {
        error:
          'Confirm that you are 18 or older and accept the terms before signing up.',
      };
    }

    try {
      const emailRedirectTo = this.resolveEmailConfirmationUrl(returnUrl);

      const { data, error } = await this.supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          emailRedirectTo,
          captchaToken: payload.captchaToken ?? undefined,
          data: {
            username: payload.username,
            full_name: payload.fullName,
            language: payload.language ?? 'en',
            default_currency_id:
              payload.defaultCurrencyId ?? DEFAULT_CURRENCY_ID,
            wallet_currency_id:
              payload.defaultCurrencyId ?? DEFAULT_CURRENCY_ID,
            timezone: payload.timezone,
            avatar_url: payload.avatarUrl ?? null,
            legal_acceptance: this.legalAcceptanceMetadata(),
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      const user = data.user;

      if (!user) {
        return { error: 'User could not be created. Please try again.' };
      }

      if (data.session) {
        const { error: profileError } = await this.supabase
          .from('profiles')
          .update({
            full_name: payload.fullName,
            avatar_url: payload.avatarUrl ?? null,
            language: payload.language ?? 'en',
            timezone: payload.timezone,
          })
          .eq('id', user.id);

        if (profileError) {
          return { error: this.normalizeProfileError(profileError) };
        }

        await this.seedDefaultCategories(data.session);
      }

      return { user, confirmationRequired: !data.session };
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  async acceptLegalTerms(): Promise<AuthResult> {
    try {
      const { data, error } = await this.supabase.auth.updateUser({
        data: { legal_acceptance: this.legalAcceptanceMetadata() },
      });

      if (error) return { error: error.message };

      if (!data?.user)
        return { error: 'Please sign in again to confirm the terms.' };

      const session = this.session();

      if (session && session.user.id === data.user.id) {
        this.state.set({
          session: { ...session, user: data.user },
          loading: false,
        });
      }

      return { user: data.user };
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  private legalAcceptanceMetadata() {
    return {
      terms_version: LEGAL_VERSION,
      privacy_version: LEGAL_VERSION,
      accepted_at: new Date().toISOString(),
      adult_confirmed: true,
    };
  }

  async resendSignupConfirmation(
    email: string,
    returnUrl?: string | null,
    captchaToken?: string | null
  ): Promise<AuthResult> {
    try {
      const { error } = await this.supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: this.resolveEmailConfirmationUrl(returnUrl),
          captchaToken: captchaToken ?? undefined,
        },
      });

      return error ? { error: error.message } : {};
    } catch (error) {
      return { error: this.normalizeUnknownError(error) };
    }
  }

  async confirmEmailFromUrl(url: string): Promise<EmailConfirmationResult> {
    try {
      const params = authUrlParams(url);

      if (
        params.has('error') ||
        params.has('error_code') ||
        params.has('error_description')
      ) {
        return { error: 'invalid_or_expired' };
      }

      let session: Session | null = null;
      const code = params.get('code');

      if (code) {
        const { data, error } = await this.supabase.auth.exchangeCodeForSession(
          code
        );

        if (error) {
          return { error: 'invalid_or_expired' };
        }

        session = data.session;
      } else {
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (accessToken && refreshToken) {
          const { data, error } = await this.supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            return { error: 'invalid_or_expired' };
          }

          session = data.session;
        } else {
          const tokenHash = params.get('token_hash');
          const type = params.get('type');

          if (tokenHash && (type === 'signup' || type === 'email')) {
            const { data, error } = await this.supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type,
            });

            if (error) {
              return { error: 'invalid_or_expired' };
            }

            session = data.session;
          } else {
            return { error: 'invalid_or_expired' };
          }
        }
      }

      if (!session) {
        return { error: 'invalid_or_expired' };
      }

      this.runInContext(() => {
        this.state.set({ session, loading: false });
      });
      await this.seedDefaultCategories(session);

      return {};
    } catch {
      return { error: 'invalid_or_expired' };
    }
  }

  async signOut(): Promise<void> {
    try {
      const { error } = await this.supabase.auth.signOut();

      if (error) {
        logError('AuthService', 'Failed to sign out', error);
      }
    } catch (error) {
      logError('AuthService', 'Failed to sign out', error);
    }
  }

  private async syncInitialSession(): Promise<void> {
    try {
      const { data } = await this.supabase.auth.getSession();
      this.runInContext(() => {
        this.state.set({
          session: data.session ?? null,
          loading: false,
        });
      });
    } catch (error) {
      this.runInContext(() => {
        this.state.set({
          session: null,
          loading: false,
        });
      });
      logError('AuthService', 'Failed to load Supabase session', error);
    }
  }

  private runInContext(fn: () => void): void {
    this.environmentInjector.runInContext(fn);
  }

  private seedDefaultCategories(session: Session): Promise<void> {
    const userId = session.user.id;
    const existingSeed = this.defaultCategorySeeds.get(userId);

    if (existingSeed) {
      return existingSeed;
    }

    const seed = this.runDefaultCategorySeed(session).finally(() => {
      this.defaultCategorySeeds.delete(userId);
    });

    this.defaultCategorySeeds.set(userId, seed);

    return seed;
  }

  private async runDefaultCategorySeed(session: Session): Promise<void> {
    const language = session.user.user_metadata['language'];

    const userLanguage =
      language === 'en' || language === 'pl' ? language : DEFAULT_LANGUAGE;

    try {
      await ensureDefaultCategoriesForUser(
        this.supabase,
        session.user.id,
        userLanguage
      );
    } catch (seedError) {
      logError('AuthService', 'Failed to seed default categories', seedError);
    }
  }

  private normalizeProfileError(error: PostgrestError): string {
    if (error.code === '23505') {
      return 'That name is already taken. Please try a different variation.';
    }

    return error.message;
  }

  private normalizeUnknownError(cause: unknown): string {
    const text = z.string().safeParse(cause);

    if (text.success) return text.data;

    if (cause instanceof Error) {
      return cause.message;
    }

    return 'Something went wrong. Please try again.';
  }

  private async accountDeletionError(cause: unknown): Promise<string> {
    const genericKey = 'settings.panels.profile.accountDeletion.errors.generic';

    const parsed = z
      .object({ context: z.instanceof(Response) })
      .safeParse(cause);

    if (!parsed.success) {
      return genericKey;
    }

    const context = parsed.data.context;

    if (!(context instanceof Response)) {
      return genericKey;
    }

    try {
      const payload = z
        .object({ code: z.string().optional() })
        .parse(await context.clone().json());

      if (payload.code === 'invalid_password') {
        return 'settings.panels.profile.accountDeletion.errors.invalidPassword';
      }

      if (payload.code === 'unauthorized') {
        return 'settings.panels.profile.accountDeletion.errors.unauthorized';
      }
    } catch {
      // Return a stable localized error when the function response is not JSON.
    }

    return genericKey;
  }

  private resolveAuthRedirectUrl(path: string): string {
    if (typeof window === 'undefined') {
      return path;
    }

    return new URL(path, window.location.origin).toString();
  }

  private resolveEmailConfirmationUrl(returnUrl?: string | null): string {
    const redirectUrl = new URL(
      this.resolveAuthRedirectUrl('/auth/confirm'),
      typeof window === 'undefined'
        ? 'http://localhost'
        : window.location.origin
    );

    redirectUrl.searchParams.set('returnUrl', safeAuthReturnUrl(returnUrl));

    return redirectUrl.toString();
  }
}

// Query parameters take precedence over fragment values with the same name.
function authUrlParams(url: string): URLSearchParams {
  const parsedUrl = new URL(url);
  const params = new URLSearchParams(parsedUrl.search);

  if (parsedUrl.hash.length > 1) {
    new URLSearchParams(parsedUrl.hash.slice(1)).forEach((value, key) => {
      if (!params.has(key)) {
        params.set(key, value);
      }
    });
  }

  return params;
}

// Reads the expiry from an access token without verifying it, as setSession()
// does to choose between the access and the refresh token; never trusted for
// who the token belongs to.
function tokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1] ?? '';
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const claims = z.object({ exp: z.number() }).safeParse(JSON.parse(json));

    return claims.success ? claims.data.exp : null;
  } catch {
    return null;
  }
}
