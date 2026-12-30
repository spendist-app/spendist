import { appRoutes } from './app.routes';
import { requireAdminGuard } from './core/admin.guard';
import { requireAuthGuard } from './core/auth.guard';
import { requirePreviewFeatureGuard } from './core/feature.guard';
import { isPrivatePath } from './private-paths';

const SESSION_GUARDS: readonly unknown[] = [
  requireAdminGuard,
  requireAuthGuard,
  requirePreviewFeatureGuard,
];

describe('isPrivatePath', () => {
  it('covers every route whose guard redirects signed-out visitors', () => {
    const guarded = appRoutes.filter((route) =>
      route.canActivate?.some((guard) => SESSION_GUARDS.includes(guard))
    );

    expect(guarded.length).toBeGreaterThan(5);
    expect(guarded.filter((route) => !isPrivatePath(`/${route.path}`))).toEqual(
      []
    );
  });

  it.each(['/', '/login', '/pl/blog', '/transactions-guide', '/oauth/consent'])(
    'leaves %s to the prerendered pages',
    (path) => {
      expect(isPrivatePath(path)).toBe(false);
    }
  );
});
