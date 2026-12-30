/**
 * First path segments of the pages that need a signed-in user.
 *
 * Prerendering has no session, so their guards would bake a redirect to the
 * landing page into the static file and drop the requested path and query.
 * These pages are rendered only in the browser instead: `app.routes.server.ts`
 * skips them and the Worker answers with the empty client shell.
 */
export const PRIVATE_PATHS = [
  'admin',
  'dashboard',
  'home',
  'modules',
  'settings',
  'transactions',
] as const;

export function isPrivatePath(pathname: string): boolean {
  const [, first] = pathname.split('/');

  return PRIVATE_PATHS.some((path) => path === first);
}
