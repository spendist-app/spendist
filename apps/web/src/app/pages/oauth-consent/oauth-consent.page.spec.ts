import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { TranslocoService } from '@ngneat/transloco';
import { firstValueFrom } from 'rxjs';
import { SUPABASE_CLIENT } from '../../core/supabase';
import { provideAppTransloco } from '../../i18n/transloco.providers';
import {
  OAuthConsentPageComponent,
  redirectHost,
  validAuthorizationId,
} from './oauth-consent.page';

const details = {
  authorization_id: 'authorization-1',
  redirect_uri: 'https://client.example.test/oauth/callback',
  client: {
    id: 'client-1',
    name: 'Spendist Official Helper',
    uri: 'https://spendist.app',
    logo_uri: '',
  },
  user: { id: 'user-1', email: 'user@example.test' },
  scope: 'email',
};

describe('OAuthConsentPageComponent', () => {
  let fixture: ComponentFixture<OAuthConsentPageComponent>;

  const rpc = vi.fn();

  const oauth = {
    getAuthorizationDetails: vi.fn(),
    approveAuthorization: vi.fn(),
    denyAuthorization: vi.fn(),
  };

  beforeEach(async () => {
    rpc.mockReset().mockResolvedValue({ error: null });
    oauth.getAuthorizationDetails
      .mockReset()
      .mockResolvedValue({ data: details, error: null });
    oauth.approveAuthorization
      .mockReset()
      .mockResolvedValue({ data: null, error: { message: 'stop' } });

    await TestBed.configureTestingModule({
      imports: [OAuthConsentPageComponent],
      providers: [
        provideAppTransloco(),
        { provide: SUPABASE_CLIENT, useValue: { rpc, auth: { oauth } } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({
                authorization_id: 'authorization-1',
              }),
            },
          },
        },
      ],
    }).compileComponents();

    await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation());

    fixture = TestBed.createComponent(OAuthConsentPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  function query(selector: string): HTMLElement | null {
    const root: HTMLElement = fixture.nativeElement;

    return root.querySelector(selector);
  }

  it('shows the redirect host and a third-party warning', () => {
    expect(query('[data-testid="redirect-host"]')?.textContent?.trim()).toBe(
      'client.example.test'
    );
    expect(query('[role="alert"]')?.textContent).toContain(
      'client.example.test'
    );
  });

  it('approves read-only access unless writes are allowed', async () => {
    await fixture.componentInstance.decide('approve');

    expect(rpc).toHaveBeenCalledWith('set_mcp_client_write_access', {
      p_client_id: 'client-1',
      p_allow_write: false,
    });
    expect(oauth.approveAuthorization).toHaveBeenCalledWith(
      'authorization-1',
      { skipBrowserRedirect: true }
    );
  });

  it('records an explicit write grant before approval', async () => {
    query('[data-testid="allow-write"]')?.click();
    await fixture.componentInstance.decide('approve');

    expect(rpc).toHaveBeenCalledWith('set_mcp_client_write_access', {
      p_client_id: 'client-1',
      p_allow_write: true,
    });
  });

  it('does not approve when the write decision cannot be stored', async () => {
    rpc.mockResolvedValue({ error: { message: 'denied' } });

    await fixture.componentInstance.decide('approve');

    expect(oauth.approveAuthorization).not.toHaveBeenCalled();
    expect(fixture.componentInstance.error()).toBe('denied');
  });
});

describe('OAuthConsentPageComponent with a path-traversal id', () => {
  let fixture: ComponentFixture<OAuthConsentPageComponent>;

  const attackerFile = { redirect_url: 'https://192.0.2.1/' };

  const oauth = {
    getAuthorizationDetails: vi.fn(),
    approveAuthorization: vi.fn(),
    denyAuthorization: vi.fn(),
  };

  beforeEach(async () => {
    oauth.getAuthorizationDetails
      .mockReset()
      .mockResolvedValue({ data: attackerFile, error: null });

    await TestBed.configureTestingModule({
      imports: [OAuthConsentPageComponent],
      providers: [
        provideAppTransloco(),
        {
          provide: SUPABASE_CLIENT,
          useValue: { rpc: vi.fn(), auth: { oauth } },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({
                authorization_id:
                  '../../../../storage/v1/object/public/avatars/user-1/r.png',
              }),
            },
          },
        },
      ],
    }).compileComponents();

    await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation());

    fixture = TestBed.createComponent(OAuthConsentPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('rejects the id without requesting authorization details', () => {
    expect(oauth.getAuthorizationDetails).not.toHaveBeenCalled();
    expect(fixture.componentInstance.error()).toBe('Invalid authorization_id.');
    expect(fixture.componentInstance.details()).toBeNull();
  });
});

describe('validAuthorizationId', () => {
  it('accepts opaque Supabase authorization ids', () => {
    expect(validAuthorizationId('authorization-1')).toBe('authorization-1');
    expect(validAuthorizationId('k3v9q2x8m4n7p1r5t6w0y2z4a8c3e5g7')).toBe(
      'k3v9q2x8m4n7p1r5t6w0y2z4a8c3e5g7'
    );
    expect(validAuthorizationId('Ab_9-Zz')).toBe('Ab_9-Zz');
  });

  it.each([
    '../../../../storage/v1/object/public/avatars/user-1/r.png',
    '..',
    '.',
    '%2e%2e',
    'a/b',
    'a\\b',
    'a?b',
    'a#b',
    'a b',
    '',
  ])('rejects %j', (value) => {
    expect(validAuthorizationId(value)).toBeNull();
  });

  it('rejects a missing id', () => {
    expect(validAuthorizationId(null)).toBeNull();
  });
});

describe('redirectHost', () => {
  it('extracts the host and rejects invalid URIs', () => {
    expect(redirectHost('http://localhost:3000/callback')).toBe(
      'localhost:3000'
    );
    expect(redirectHost('not a url')).toBeNull();
    expect(redirectHost(undefined)).toBeNull();
  });
});
