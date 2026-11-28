import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {Role, SectionScope, UserModel} from '../models/user.model';
import {SessionService} from '../services/session.service';
import {globalScopeGuard} from './global-scope.guard';
import {permissionGuard} from './permission.guard';
import {roleGuard} from './role.guard';

describe('RBAC & SectionScope guards and capabilities', () => {
  let sessionService: SessionService;
  let router: Router;

  const buildUser = (
    roles: Role[],
    sectionScope: SectionScope = 'MASCULINE',
    permissions?: string[]
  ): UserModel => ({
    id: 'user-1',
    username: 'tester',
    memberId: 'member-1',
    roles,
    sectionScope,
    forcePasswordChange: false,
    locked: false,
    ...(permissions ? { permissions } : {}),
  });

  const makeRoute = (roles?: Role[], dataExtras?: Record<string, unknown>): ActivatedRouteSnapshot =>
    ({
      data: {
        ...(roles ? { roles } : {}),
        ...(dataExtras ?? {}),
      },
    }) as unknown as ActivatedRouteSnapshot;

  const dummyState = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    sessionService = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('grants full global and admin capabilities to SUPER_ADMIN even if stored scope is MASCULINE', () => {
    sessionService.create(buildUser([Role.SUPER_ADMIN], 'MASCULINE'));

    expect(sessionService.isGlobalScope()).toBeTrue();
    expect(sessionService.canAccessMembers()).toBeTrue();
    expect(sessionService.canManageMandates()).toBeTrue();
    expect(sessionService.canManageMandateLifecycle()).toBeTrue();
    expect(sessionService.canManageClubs()).toBeTrue();
    expect(sessionService.canManageUsers()).toBeTrue();
    expect(sessionService.canAccessConfigurations()).toBeTrue();
    expect(sessionService.getDefaultLandingRoute()).toBe('/members/list-members');
  });

  it('keeps section-scoped ADMIN out of global mandate mutations while allowing section admin tasks', () => {
    sessionService.create(buildUser([Role.ADMIN], 'FEMININE'));

    expect(sessionService.isGlobalScope()).toBeFalse();
    expect(sessionService.canAccessMembers()).toBeTrue();
    expect(sessionService.canManageMandates()).toBeFalse();
    expect(sessionService.canManageMandateLifecycle()).toBeFalse();
    expect(sessionService.canManageClubs()).toBeTrue();
    expect(sessionService.canManageUsers()).toBeTrue();
    expect(sessionService.canAccessConfigurations()).toBeTrue();
    expect(sessionService.getDefaultLandingRoute()).toBe('/members/list-members');
  });

  it('restricts SECRETAIRE_GENERAL from users, configurations, clubs, and mandate CRUD', () => {
    sessionService.create(buildUser([Role.SECRETAIRE_GENERAL], 'GLOBAL'));

    expect(sessionService.canAccessMembers()).toBeTrue();
    expect(sessionService.canAccessOrganisation()).toBeTrue();
    expect(sessionService.canManageMandateLifecycle()).toBeTrue();
    expect(sessionService.canManageMandates()).toBeFalse();
    expect(sessionService.canManageClubs()).toBeFalse();
    expect(sessionService.canManageUsers()).toBeFalse();
    expect(sessionService.canAccessConfigurations()).toBeFalse();
  });

  it('redirects standard USER away from /members on default landing', () => {
    sessionService.create(buildUser([Role.USER], 'MASCULINE', []));

    expect(sessionService.canAccessMembers()).toBeFalse();
    expect(sessionService.canAccessMandates()).toBeFalse();
    expect(sessionService.canAccessOrganisation()).toBeFalse();
    expect(sessionService.canAccessConfigurations()).toBeFalse();
    expect(sessionService.getDefaultLandingRoute()).toBe('/profile');
  });

  it('permissionGuard enforces required fine-grained permissions from user effective permissions', () => {
    sessionService.create(buildUser([Role.USER], 'MASCULINE', ['MEMBER_READ', 'MEMBER_EXPORT']));

    const allowed = TestBed.runInInjectionContext(() =>
      permissionGuard(makeRoute(undefined, { permissions: ['MEMBER_EXPORT'] }), dummyState)
    );
    expect(allowed).toBeTrue();

    const denied = TestBed.runInInjectionContext(() =>
      permissionGuard(makeRoute(undefined, { permissions: ['ROLE_MANAGE'] }), dummyState)
    );
    expect(denied instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(denied as UrlTree)).toBe('/auth/unauthorized');
  });

  it('roleGuard allows matching role and redirects non-matching role to /auth/unauthorized', () => {
    sessionService.create(buildUser([Role.SECRETAIRE_GENERAL], 'GLOBAL'));

    const allowed = TestBed.runInInjectionContext(() =>
      roleGuard(makeRoute([Role.ADMIN, Role.SECRETAIRE_GENERAL]), dummyState)
    );
    expect(allowed).toBeTrue();

    const denied = TestBed.runInInjectionContext(() =>
      roleGuard(makeRoute([Role.ADMIN, Role.SUPER_ADMIN]), dummyState)
    );
    expect(denied instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(denied as UrlTree)).toBe('/auth/unauthorized');
  });

  it('globalScopeGuard blocks section-scoped users and allows GLOBAL principals', () => {
    sessionService.create(buildUser([Role.ADMIN], 'FEMININE'));
    const blocked = TestBed.runInInjectionContext(() =>
      globalScopeGuard(makeRoute(), dummyState)
    );
    expect(blocked instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(blocked as UrlTree)).toBe('/auth/unauthorized');

    sessionService.create(buildUser([Role.SUPER_ADMIN], 'MASCULINE'));
    const allowed = TestBed.runInInjectionContext(() =>
      globalScopeGuard(makeRoute(), dummyState)
    );
    expect(allowed).toBeTrue();
  });
});
