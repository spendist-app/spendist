import { webcrypto } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../worker';

describe('HTML fallback at the production Worker', () => {
  it.each(['GET', 'HEAD'])(
    'serves a fallback body without an index.html redirect for %s',
    async (method) => {
      const requestedPaths: string[] = [];

      const response = await worker.fetch(
        new Request('https://spendist.app/unknown-page', {
          method,
          headers: { accept: 'text/html' },
        }),
        {
          ASSETS: {
            fetch: async (request: Request) => {
              const pathname = new URL(request.url).pathname;

              requestedPaths.push(pathname);
              expect(request.method).toBe(method);

              if (pathname === '/index.html') {
                return new Response(null, {
                  status: 307,
                  headers: { location: '/' },
                });
              }

              return pathname === '/'
                ? new Response(
                    method === 'HEAD' ? null : '<app-root></app-root>'
                  )
                : new Response(null, { status: 404 });
            },
          },
        }
      );

      expect(requestedPaths).toEqual(['/unknown-page', '/']);
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
      expect(await response.text()).toBe(
        method === 'HEAD' ? '' : '<app-root></app-root>'
      );
    }
  );
});

describe('administrator navigation at the production Worker', () => {
  it('serves public production runtime configuration ahead of a local asset', async () => {
    const fetchAsset = vi.fn(
      async () => new Response('local configuration must not be served')
    );

    const response = await worker.fetch(
      new Request('https://spendist.app/env.js'),
      {
        ASSETS: { fetch: fetchAsset },
        SUPABASE_URL: 'https://production.example',
        SUPABASE_PUBLISHABLE_KEY: 'fake-public-test-key',
        NG_APP_TURNSTILE_SITE_KEY: 'fake-turnstile-site-key',
      }
    );

    const body = await response.text();
    const policy = response.headers.get('Content-Security-Policy') ?? '';

    expect(fetchAsset).not.toHaveBeenCalled();
    expect(body).toContain('https://production.example');
    expect(body).not.toContain('127.0.0.1');
    expect(body).toContain(
      '"NG_APP_TURNSTILE_SITE_KEY":"fake-turnstile-site-key"'
    );
    expect(policy).toMatch(
      /script-src 'self' https:\/\/challenges\.cloudflare\.com /
    );
    expect(policy).toMatch(
      /frame-src 'self' https:\/\/challenges\.cloudflare\.com;/
    );
    // The Angular service worker fetches the Turnstile script via connect-src.
    expect(policy).toMatch(
      /connect-src [^;]*https:\/\/challenges\.cloudflare\.com /
    );
    // Cloudflare Web Analytics: the injected beacon script and its reports.
    expect(policy).toMatch(
      /script-src [^;]*https:\/\/static\.cloudflareinsights\.com;/
    );
    expect(policy).toMatch(
      /connect-src [^;]*https:\/\/static\.cloudflareinsights\.com https:\/\/cloudflareinsights\.com /
    );
    // The logo picker reads the Dashboard Icons list and images from jsDelivr.
    expect(policy).toMatch(/connect-src [^;]*https:\/\/cdn\.jsdelivr\.net;/);
    // No other third-party host may receive data.
    expect(policy).not.toMatch(/connect-src [^;]*https: /);
    expect(response.headers.get('Content-Security-Policy')).not.toMatch(
      /localhost|127\.0\.0\.1/
    );
    expect(response.headers.get('Cache-Control')).toContain('no-store');
  });

  it.each([
    '/admin',
    '/admin/',
    '/transactions?q=rent&period=all',
    '/settings/connected-apps',
    '/modules/recurring-payments',
    '/modules/recurring-payments/6b1d3c0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e',
  ])(
    'serves the client shell for direct navigation to %s',
    async (path) => {
      const fetchAsset = vi.fn(
        async (request: Request) =>
          new Response(
            new URL(request.url).pathname === '/index.csr'
              ? '<app-root></app-root>'
              : '<meta http-equiv="refresh" content="0; url=/login">',
            { headers: { 'Cache-Control': 'public, max-age=600' } }
          )
      );

      const response = await worker.fetch(
        new Request('https://spendist.app' + path, {
          headers: { Cookie: 'session=opaque-test-session' },
        }),
        { ASSETS: { fetch: fetchAsset } }
      );

      expect(response.status).toBe(200);
      expect(await response.text()).toBe('<app-root></app-root>');
      expect(response.headers.get('Cache-Control')).toContain('no-store');
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    }
  );

  it('keeps HEAD checks on the same protected navigation path', async () => {
    const fetchAsset = vi.fn(async (request: Request) => {
      expect(request.method).toBe('HEAD');
      expect(new URL(request.url).pathname).toBe('/index.csr');

      return new Response(null);
    });

    const response = await worker.fetch(
      new Request('https://spendist.app/admin', { method: 'HEAD' }),
      { ASSETS: { fetch: fetchAsset } }
    );

    expect(await response.text()).toBe('');
    expect(response.headers.get('Cache-Control')).toContain('no-store');
  });
});

describe('bundled brand logos at the production Worker', () => {
  it('lets browsers cache a bundled logo for a week', async () => {
    const response = await worker.fetch(
      new Request('https://spendist.app/logos/simple-icons/netflix.svg', {
        headers: { accept: 'image/avif,image/webp,image/svg+xml,*/*' },
      }),
      {
        ASSETS: {
          fetch: async () =>
            new Response('<svg></svg>', {
              headers: { 'content-type': 'image/svg+xml' },
            }),
        },
      }
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=604800'
    );
  });

  it('answers a missing logo with 404 instead of the application page', async () => {
    const fetchAsset = vi.fn(
      async () => new Response(null, { status: 404 })
    );

    const response = await worker.fetch(
      new Request('https://spendist.app/logos/simple-icons/missing.svg', {
        headers: { accept: 'image/avif,image/webp,image/svg+xml,*/*' },
      }),
      { ASSETS: { fetch: fetchAsset } }
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBeNull();
    expect(fetchAsset).toHaveBeenCalledTimes(1);
  });
});

describe('Angular service worker script at the production Worker', () => {
  // Workers provide Web Crypto; the jsdom test environment does not.
  beforeEach(() => {
    vi.stubGlobal('crypto', webcrypto);

    return () => vi.unstubAllGlobals();
  });

  const serveWorker = (env: Record<string, string> = {}) =>
    worker.fetch(new Request('https://spendist.app/ngsw-worker.js'), {
      ASSETS: {
        fetch: async () =>
          new Response('self.ngsw = true;', {
            headers: {
              'Content-Type': 'text/javascript',
              'Content-Length': '17',
              ETag: '"build"',
            },
          }),
      },
      ...env,
    });

  it('ends the script with a fingerprint of its Content-Security-Policy', async () => {
    const response = await serveWorker();
    const body = await response.text();

    expect(body).toMatch(
      /^self\.ngsw = true;\n\/\/ Content-Security-Policy sha256-[0-9a-f]{64}\n$/
    );
    expect(response.headers.get('Content-Length')).toBeNull();
    expect(response.headers.get('ETag')).toBeNull();
    expect(response.headers.get('Cache-Control')).toContain('no-store');
  });

  // Browsers reinstall a service worker only when its script's bytes change;
  // the installed worker keeps the policy it was first served with.
  it('changes the script when the policy changes', async () => {
    const first = await (await serveWorker()).text();

    const second = await (
      await serveWorker({ SUPABASE_URL: 'https://other.example' })
    ).text();

    expect(first).not.toBe(second);
    expect(await (await serveWorker()).text()).toBe(first);
  });
});
