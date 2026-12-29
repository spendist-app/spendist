import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { SUPABASE_CLIENT, SUPABASE_CONFIG } from './supabase';
import { LEGAL_VERSION } from '../pages/legal/legal-content.generated';

function createSupabaseMock() {
  const sessionState: TestSessionState = { current: null };

  return {
    sessionState,
    auth: {
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      getSession: vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve({ data: { session: sessionState.current } })
        ),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
      signUp: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'new-user',
            email: 'new@example.com',
            user_metadata: {},
          },
          session: null,
        },
        error: null,
      }),
      resend: vi.fn().mockResolvedValue({ error: null }),
      exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
      setSession: vi.fn().mockResolvedValue({ error: null }),
      verifyOtp: vi.fn().mockResolvedValue({ error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      updateUser: vi.fn().mockResolvedValue({ error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: {
          user: { id: 'user-1', email: 'test@example.com', user_metadata: {} },
        },
        error: null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    functions: {
      invoke: vi.fn().mockResolvedValue({
        data: { deleted: true },
        error: null,
      }),
    },
  };
}

describe('AuthService password flows', () => {
  let supabase: ReturnType<typeof createSupabaseMock>;

  beforeEach(() => {
    supabase = createSupabaseMock();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: SUPABASE_CLIENT,
          useValue: supabase,
        },
        {
          provide: SUPABASE_CONFIG,
          useValue: { url: 'http://127.0.0.1:54321', anonKey: 'test-anon-key' },
        },
      ],
    });
  });

  it('requests password reset with reset-password redirect', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.requestPasswordReset(
      'test@example.com',
      'captcha-token'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'test@example.com',
      expect.objectContaining({
        redirectTo: expect.stringContaining('/reset-password'),
        captchaToken: 'captcha-token',
      })
    );
  });

  it('exchanges recovery code from reset URL', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.establishPasswordRecoverySession(
      'http://localhost:4200/reset-password?code=recovery-code'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith(
      'recovery-code'
    );
  });

  it('reauthenticates before changing password', async () => {
    supabase.sessionState.current = {
      user: { id: 'user-1', email: 'test@example.com', user_metadata: {} },
    };
    const service = TestBed.inject(AuthService);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const result = await service.changePassword(
      'Current123',
      'Next1234',
      'captcha-token'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'Current123',
      options: { captchaToken: 'captcha-token' },
    });
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      password: 'Next1234',
    });
  });

  it('deletes the account through the Edge Function and clears the local session', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.deleteAccount('Current123');

    expect(result.error).toBeUndefined();
    expect(supabase.functions.invoke).toHaveBeenCalledWith('delete-account', {
      body: { password: 'Current123' },
    });
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(service.isAuthenticated()).toBe(false);
  });

  it('maps an invalid deletion password to a localized error', async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: {
        context: new Response(JSON.stringify({ code: 'invalid_password' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }),
      },
    });
    const service = TestBed.inject(AuthService);

    const result = await service.deleteAccount('WrongPassword');

    expect(result.error).toBe(
      'settings.panels.profile.accountDeletion.errors.invalidPassword'
    );
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
  });

  it('returns a confirmation-required result and preserves a safe return URL', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.signUp(
      {
        email: 'new@example.com',
        password: 'Password123',
        username: 'new_user',
        fullName: 'New User',
        timezone: 'Europe/Warsaw',
        adultConfirmed: true,
        termsAccepted: true,
      },
      '/allowance/invite?token=invitation'
    );

    expect(result.confirmationRequired).toBe(true);
    expect(supabase.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          emailRedirectTo: expect.stringMatching(
            /\/auth\/confirm\?returnUrl=%2Fallowance%2Finvite%3Ftoken%3Dinvitation$/
          ),
          data: expect.objectContaining({
            avatar_url: null,
            legal_acceptance: {
              terms_version: LEGAL_VERSION,
              privacy_version: LEGAL_VERSION,
              accepted_at: expect.any(String),
              adult_confirmed: true,
            },
          }),
        }),
      })
    );
  });

  it('replaces an unsafe signup return URL with the dashboard', async () => {
    const service = TestBed.inject(AuthService);

    await service.signUp(
      {
        email: 'new@example.com',
        password: 'Password123',
        username: 'new_user',
        fullName: 'New User',
        timezone: 'Europe/Warsaw',
        adultConfirmed: true,
        termsAccepted: true,
      },
      '//malicious.example/path'
    );

    expect(supabase.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          emailRedirectTo: expect.stringMatching(
            /\/auth\/confirm\?returnUrl=%2Fdashboard$/
          ),
        }),
      })
    );
  });

  it('resends the signup confirmation with the same callback', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.resendSignupConfirmation(
      'new@example.com',
      '/dashboard',
      'captcha-token'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'new@example.com',
      options: {
        emailRedirectTo: expect.stringMatching(
          /\/auth\/confirm\?returnUrl=%2Fdashboard$/
        ),
        captchaToken: 'captcha-token',
      },
    });
  });

  it.each([
    { adultConfirmed: false, termsAccepted: true },
    { adultConfirmed: true, termsAccepted: false },
  ])(
    'does not register without both declarations: %o',
    async (declarations) => {
      const service = TestBed.inject(AuthService);

      const result = await service.signUp({
        email: 'new@example.com',
        password: 'Password123',
        username: 'new_user',
        fullName: 'New User',
        timezone: 'UTC',
        ...declarations,
      });

      expect(result.error).toBeTruthy();
      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    }
  );

  it('persists current terms confirmation and updates the active user', async () => {
    supabase.sessionState.current = {
      user: { id: 'user-1', user_metadata: {} },
    };
    const service = TestBed.inject(AuthService);
    await Promise.resolve();

    const acceptance = {
      terms_version: LEGAL_VERSION,
      privacy_version: LEGAL_VERSION,
      accepted_at: '2026-09-30T12:00:00.000Z',
      adult_confirmed: true,
    };

    supabase.auth.updateUser.mockResolvedValue({
      data: {
        user: { id: 'user-1', user_metadata: { legal_acceptance: acceptance } },
      },
      error: null,
    });

    const result = await service.acceptLegalTerms();

    expect(result.error).toBeUndefined();
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      data: {
        legal_acceptance: { ...acceptance, accepted_at: expect.any(String) },
      },
    });
    expect(service.session()?.user.user_metadata['legal_acceptance']).toEqual(
      acceptance
    );
  });

  it('does not report successful confirmation when updating Auth fails', async () => {
    supabase.auth.updateUser.mockResolvedValue({
      error: { message: 'Unavailable' },
    });

    const result = await TestBed.inject(AuthService).acceptLegalTerms();

    expect(result.error).toBe('Unavailable');
    expect(result.user).toBeUndefined();
  });

  it('exchanges an email confirmation code and establishes the session', async () => {
    const session = {
      user: { id: 'new-user', email: 'new@example.com', user_metadata: {} },
    };

    supabase.auth.exchangeCodeForSession.mockResolvedValueOnce({
      data: { session },
      error: null,
    });
    const service = TestBed.inject(AuthService);

    const result = await service.confirmEmailFromUrl(
      'http://localhost:4200/auth/confirm?code=confirmation-code'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith(
      'confirmation-code'
    );
    expect(service.session()).toBe(session);
  });

  it('accepts an implicit confirmation session from the URL fragment', async () => {
    const session = {
      user: { id: 'new-user', email: 'new@example.com', user_metadata: {} },
    };

    supabase.auth.setSession.mockResolvedValueOnce({
      data: { session },
      error: null,
    });
    const service = TestBed.inject(AuthService);

    const result = await service.confirmEmailFromUrl(
      'http://localhost:4200/auth/confirm#access_token=access&refresh_token=refresh'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.setSession).toHaveBeenCalledWith({
      access_token: 'access',
      refresh_token: 'refresh',
    });
  });

  it('verifies a supported signup token hash', async () => {
    const session = {
      user: { id: 'new-user', email: 'new@example.com', user_metadata: {} },
    };

    supabase.auth.verifyOtp.mockResolvedValueOnce({
      data: { session },
      error: null,
    });
    const service = TestBed.inject(AuthService);

    const result = await service.confirmEmailFromUrl(
      'http://localhost:4200/auth/confirm?token_hash=hash&type=signup'
    );

    expect(result.error).toBeUndefined();
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: 'hash',
      type: 'signup',
    });
  });

  it('rejects callback errors without exposing provider details', async () => {
    const service = TestBed.inject(AuthService);

    const result = await service.confirmEmailFromUrl(
      'http://localhost:4200/auth/confirm?error=access_denied&error_description=secret'
    );

    expect(result).toEqual({ error: 'invalid_or_expired' });
    expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('rejects callback URLs without confirmation credentials', async () => {
    supabase.sessionState.current = {
      user: {
        id: 'existing-user',
        email: 'test@example.com',
        user_metadata: {},
      },
    };
    const service = TestBed.inject(AuthService);

    const result = await service.confirmEmailFromUrl(
      'http://localhost:4200/auth/confirm'
    );

    expect(result.error).toBe('invalid_or_expired');
  });
  describe('email links while signed in', () => {
    const verifyUrl = 'http://127.0.0.1:54321/auth/v1/user';
    const fetchMock = vi.fn<typeof fetch>();

    const token = (sub: string, exp?: number) =>
      'header.' +
      btoa(JSON.stringify({ sub, exp })).replace(/=+$/, '') +
      '.sig';

    const unexpired = (sub: string) =>
      token(sub, Math.floor(Date.now() / 1000) + 3600);

    const verifiedAs = (id: string) =>
      fetchMock.mockImplementation(async () => Response.json({ id }));

    beforeEach(() => {
      // Stands in for Supabase Auth, so no test here reaches a network.
      fetchMock.mockReset();
      fetchMock.mockImplementation(
        async () => new Response(null, { status: 403 })
      );
      vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('lets a link for the signed-in account through', async () => {
      supabase.sessionState.current = {
        user: { id: 'user-1', email: 'me@example.com' },
      };
      verifiedAs('user-1');

      const service = TestBed.inject(AuthService);
      const accessToken = unexpired('user-1');

      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/reset-password#access_token=${accessToken}&refresh_token=r&type=recovery`
        )
      ).resolves.toBeNull();

      expect(fetchMock).toHaveBeenCalledExactlyOnceWith(verifyUrl, {
        headers: {
          apikey: 'test-anon-key',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      expect(supabase.auth.getUser).not.toHaveBeenCalled();
    });

    it('asks when Supabase Auth places the link token in another account', async () => {
      supabase.sessionState.current = {
        user: { id: 'user-1', email: 'me@example.com' },
      };
      verifiedAs('someone-else');

      const service = TestBed.inject(AuthService);
      const accessToken = unexpired('user-1');

      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/auth/confirm#access_token=${accessToken}&refresh_token=r&type=signup`
        )
      ).resolves.toBe('me@example.com');
    });

    it('does not trust a forged token naming the signed-in account', async () => {
      supabase.sessionState.current = {
        user: { id: 'user-1', email: 'me@example.com' },
      };

      const service = TestBed.inject(AuthService);
      const forged = unexpired('user-1');

      // Expired, so setSession() would sign in with the foreign refresh token.
      const expired = token('user-1', 1);

      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/auth/confirm#access_token=${expired}&refresh_token=foreign-refresh&type=signup`
        )
      ).resolves.toBe('me@example.com');
      expect(fetchMock).not.toHaveBeenCalled();

      // Unexpired, but Supabase Auth rejects its signature.
      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/auth/confirm#access_token=${forged}&refresh_token=foreign-refresh&type=signup`
        )
      ).resolves.toBe('me@example.com');
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([verifyUrl]);

      // Without a refresh token the confirmation applies the token hash.
      fetchMock.mockClear();

      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/auth/confirm?token_hash=foreign-hash&type=email#access_token=${forged}`
        )
      ).resolves.toBe('me@example.com');
      expect(fetchMock).not.toHaveBeenCalled();

      // A check that cannot complete leaves the account unverified.
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

      await expect(
        service.accountSwitchFromUrl(
          `http://127.0.0.1:4200/reset-password#access_token=${forged}&refresh_token=foreign-refresh&type=recovery`
        )
      ).resolves.toBe('me@example.com');

      expect(supabase.auth.getUser).not.toHaveBeenCalled();
      expect(supabase.auth.setSession).not.toHaveBeenCalled();
      expect(supabase.auth.verifyOtp).not.toHaveBeenCalled();
      expect(supabase.auth.signOut).not.toHaveBeenCalled();
    });

    it('asks before a link replaces the session with another account', async () => {
      supabase.sessionState.current = {
        user: { id: 'user-1', email: 'me@example.com' },
      };

      const service = TestBed.inject(AuthService);

      for (const link of [
        `https://spendist.app/auth/confirm#access_token=${token(
          'someone-else'
        )}&refresh_token=r&type=signup`,
        'https://spendist.app/auth/confirm?token_hash=abc&type=signup',
        'https://spendist.app/auth/confirm?code=abc',
        'https://spendist.app/auth/confirm#access_token=garbage&refresh_token=r',
        // A nested "sub" must not be mistaken for the token's own subject.
        `https://spendist.app/auth/confirm#access_token=header.${btoa(
          JSON.stringify({ user_metadata: { sub: 'user-1' }, sub: 'other' })
        ).replace(/=+$/, '')}.sig&refresh_token=r`,
      ]) {
        await expect(service.accountSwitchFromUrl(link)).resolves.toBe(
          'me@example.com'
        );
      }

      expect(supabase.auth.setSession).not.toHaveBeenCalled();
      expect(supabase.auth.verifyOtp).not.toHaveBeenCalled();
      expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
    });

    it('does not ask without a session or without link credentials', async () => {
      const service = TestBed.inject(AuthService);

      await expect(
        service.accountSwitchFromUrl(
          'https://spendist.app/auth/confirm?code=abc'
        )
      ).resolves.toBeNull();

      supabase.sessionState.current = {
        user: { id: 'user-1', email: 'me@example.com' },
      };

      await expect(
        service.accountSwitchFromUrl('https://spendist.app/reset-password')
      ).resolves.toBeNull();
    });
  });
});

interface TestSessionState {
  current: {
    user: { id: string; email?: string; user_metadata?: { language?: string } };
  } | null;
}
