import {
  buildOAuthProtectedResourceMetadata,
  createMcpHandler,
  getOAuthProtectedResourceMetadataUrl,
  hostHeaderValidationResponse,
  oauthMetadataResponse,
  originValidationResponse,
  preloadSchemas,
  requireBearerAuth,
  type AuthMetadataOptions,
  type McpHttpHandler,
} from '@modelcontextprotocol/server';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireEnvironment, type McpEnvironment } from './config';
import { SupabaseTokenVerifier } from './auth';
import { MCP_REQUESTABLE_SCOPES, allowsWrite } from './scopes';
import { createSpendistMcpServer } from './server';

preloadSchemas();

/** User ID that SupabaseTokenVerifier verified for the bearer token. */
const VerifiedUser = z.object({ userId: z.string().uuid() });

const app = new Hono<{ Bindings: McpEnvironment }>();

const handlers = new WeakMap<McpEnvironment, McpHttpHandler>();

const MODERN_PROTOCOL_VERSION = '2026-07-28';

function oauthMetadata(env: McpEnvironment) {
  const issuer = env.MCP_OAUTH_ISSUER.replace(/\/$/u, '');

  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/clients/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
  };
}

function protectedResource(env: McpEnvironment) {
  return buildOAuthProtectedResourceMetadata(metadataOptions(env));
}

function metadataOptions(env: McpEnvironment): AuthMetadataOptions {
  return {
    oauthMetadata: oauthMetadata(env),
    resourceServerUrl: new URL(env.MCP_RESOURCE_URL),
    serviceDocumentationUrl: new URL('https://spendist.app/docs/mcp'),
    resourceName: 'Spendist MCP',
    scopesSupported: MCP_REQUESTABLE_SCOPES,
  };
}

function allowedHosts(env: McpEnvironment): string[] {
  return [
    ...new Set(
      [
        new URL(env.MCP_RESOURCE_URL).hostname,
        ...(env.MCP_ALLOWED_HOSTS?.split(',') ?? []),
      ].flatMap((host) => {
        const normalized = host.trim();

        return normalized ? [normalized] : [];
      })
    ),
  ];
}

function handlerFor(env: McpEnvironment): McpHttpHandler {
  const current = handlers.get(env);

  if (current) return current;

  const handler = createMcpHandler(
    ({ authInfo }) => {
      if (!authInfo) {
        throw new Error('Authenticated MCP request context is required.');
      }

      return createSpendistMcpServer(
        {
          supabaseUrl: env.SUPABASE_URL,
          publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
          accessToken: authInfo.token,
          clientId: authInfo.clientId,
          userId: VerifiedUser.safeParse(authInfo.extra).data?.userId,
        },
        { allowWrite: allowsWrite(authInfo.scopes) }
      );
    },
    // Tool inputs are small JSON documents; the SDK default is 4 MiB.
    { legacy: 'stateless', maxRequestBodySize: 512 * 1024 }
  );

  handlers.set(env, handler);

  return handler;
}

/**
 * Some MCP clients show only a generic internal error for a 401 challenge.
 * The challenge keeps its status and WWW-Authenticate header, so OAuth
 * discovery is unchanged; its body becomes a JSON-RPC error that says how to
 * recover.
 */
const AUTHORIZATION_REQUIRED_MESSAGE =
  'Spendist MCP authorization is missing or expired. Reconnect Spendist in your MCP client settings and sign in again.';

/** Request bodies above this size are not parsed only to echo their id. */
const MAX_CHALLENGE_ID_BODY = 64 * 1024;

const RequestId = z.object({ id: z.union([z.string(), z.number()]) });

const OAuthChallengeBody = z.object({
  error: z.string(),
  error_description: z.string().optional(),
});

async function requestId(request: Request): Promise<string | number | null> {
  const length = Number(request.headers.get('Content-Length'));

  if (!Number.isSafeInteger(length) || length <= 0) return null;

  if (length > MAX_CHALLENGE_ID_BODY) return null;

  try {
    return RequestId.parse(await request.clone().json()).id;
  } catch {
    return null;
  }
}

async function readableAuthChallenge(
  request: Request,
  challenge: Response
): Promise<Response> {
  if (challenge.status !== 401) return challenge;

  const oauth = OAuthChallengeBody.safeParse(
    await challenge.json().catch(() => null)
  );

  const headers = new Headers(challenge.headers);

  headers.delete('Content-Length');

  return Response.json(
    {
      jsonrpc: '2.0',
      id: await requestId(request),
      error: {
        code: -32001,
        message: AUTHORIZATION_REQUIRED_MESSAGE,
        ...(oauth.success && { data: oauth.data }),
      },
    },
    { status: 401, headers }
  );
}

function metadataDocumentResponse<T>(request: Request, metadata: T): Response {
  const headers = { 'Access-Control-Allow-Origin': '*' };

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      },
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return Response.json(
      { error: 'method_not_allowed' },
      { status: 405, headers: { ...headers, Allow: 'GET, HEAD, OPTIONS' } }
    );
  }

  return request.method === 'HEAD'
    ? new Response(null, { headers })
    : Response.json(metadata, { headers });
}

app.get('/health', (context) =>
  context.json({
    status: 'ok',
    service: 'spendist-mcp',
    version: '1.0.0',
    protocolVersion: MODERN_PROTOCOL_VERSION,
  })
);

app.use('/.well-known/*', async (context, next) => {
  const env = requireEnvironment(context.env);
  const response = oauthMetadataResponse(context.req.raw, metadataOptions(env));

  if (response) return response;

  return next();
});

app.all('/.well-known/oauth-protected-resource', (context) => {
  const env = requireEnvironment(context.env);

  return metadataDocumentResponse(context.req.raw, protectedResource(env));
});

app.all('/mcp', async (context) => {
  const env = requireEnvironment(context.env);
  const hosts = allowedHosts(env);

  const rejected =
    hostHeaderValidationResponse(context.req.raw, hosts) ??
    originValidationResponse(context.req.raw, hosts);

  if (rejected) return rejected;

  const gate = requireBearerAuth({
    verifier: new SupabaseTokenVerifier(env),
    resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(
      new URL(env.MCP_RESOURCE_URL)
    ),
  });

  const auth = await gate(context.req.raw);

  if (auth instanceof Response) {
    return readableAuthChallenge(context.req.raw, auth);
  }

  return handlerFor(env).fetch(context.req.raw, { authInfo: auth });
});

export default app;
