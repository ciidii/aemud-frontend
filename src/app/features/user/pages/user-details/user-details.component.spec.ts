import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router';
import {of, throwError} from 'rxjs';
import {Role} from '../../../../core/models/user.model';
import {SessionService} from '../../../../core/services/session.service';
import {AemudTheme, ThemeService} from '../../../../core/services/theme.service';
import {ToastService} from '../../../../core/services/toast.service';
import {RoleHttpService} from '../../services/role.service';
import {UserResponseDto, UserService} from '../../services/user.service';
import {UserDetailsComponent} from './user-details.component';

function buildUserDto(overrides: Partial<UserResponseDto> = {}): UserResponseDto {
  return {
    id: 'user-1',
    username: 'moussa.diop',
    roles: [Role.USER],
    permissions: [],
    inheritedPermissions: [],
    permissionOverrides: [],
    locked: false,
    forcePasswordChange: false,
    memberId: 'mem-1',
    sectionScope: 'MASCULINE',
    ...overrides,
  };
}

describe('UserDetailsComponent Mon Espace & Apparence', () => {
  let userServiceSpy: jasmine.SpyObj<UserService>;
  let roleServiceSpy: jasmine.SpyObj<RoleHttpService>;
  let themeSignal: ReturnType<typeof signal<AemudTheme>>;
  let themeServiceSpy: jasmine.SpyObj<ThemeService>;

  function configureTestingModule(routeData: Record<string, unknown>, params: Record<string, string>, query: Record<string, string> = {}) {
    const mockUser = buildUserDto();

    userServiceSpy = jasmine.createSpyObj<UserService>('UserService', [
      'getCurrentUserProfile',
      'getUserById',
      'lockUser',
      'unlockUser',
      'forcePasswordChange',
      'changePassword',
      'deleteUser',
      'updatePermissionOverrides',
    ]);
    userServiceSpy.getCurrentUserProfile.and.returnValue(
      of({ status: 'OK', result: 'SUCCESS', error: null, data: mockUser })
    );
    userServiceSpy.getUserById.and.returnValue(
      of({ status: 'OK', result: 'SUCCESS', error: null, data: buildUserDto({ id: 'user-2', username: 'other.user' }) })
    );

    roleServiceSpy = jasmine.createSpyObj<RoleHttpService>('RoleHttpService', ['getPermissions']);
    roleServiceSpy.getPermissions.and.returnValue(
      of({ status: 'OK', result: 'SUCCESS', error: null, data: [] })
    );

    themeSignal = signal<AemudTheme>('light');
    themeServiceSpy = jasmine.createSpyObj<ThemeService>('ThemeService', ['setTheme'], {
      theme: themeSignal,
    });
    themeServiceSpy.setTheme.and.callFake((next: AemudTheme) => themeSignal.set(next));

    return TestBed.configureTestingModule({
      imports: [UserDetailsComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(params),
              queryParamMap: convertToParamMap(query),
              data: routeData,
            },
          },
        },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate', 'navigateByUrl']) },
        { provide: UserService, useValue: userServiceSpy },
        { provide: RoleHttpService, useValue: roleServiceSpy },
        { provide: ThemeService, useValue: themeServiceSpy },
        {
          provide: SessionService,
          useValue: {
            getCurrentUser: () => mockUser,
            isSuperAdmin: () => false,
            isAdmin: () => false,
            canManageUsers: () => true,
            hasPermission: () => false,
            canManageUserPermissions: () => false,
            canAccessMembers: () => false,
            getDefaultLandingRoute: () => '/profile',
          },
        },
        {
          provide: ToastService,
          useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error', 'fromApiError']),
        },
      ],
    }).compileComponents();
  }

  it('displays Apparence tab and Mon Espace title on selfProfile and allows switching theme', async () => {
    await configureTestingModule({ selfProfile: true }, {}, { tab: 'apparence' });

    const fixture: ComponentFixture<UserDetailsComponent> = TestBed.createComponent(UserDetailsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isSelfProfile()).toBeTrue();
    expect(component.activeTab()).toBe('apparence');
    expect(component.breadcrumbs()).toEqual([{ label: 'Mon Espace' }]);

    const html = fixture.nativeElement.textContent as string;
    expect(html).toContain('Mon Espace');
    expect(html).toContain('Apparence');
    expect(html).toContain('Mode Sombre');

    const darkButton = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(btn => btn.textContent?.includes('Mode Sombre'));
    expect(darkButton).toBeTruthy();
    darkButton!.click();

    expect(themeServiceSpy.setTheme).toHaveBeenCalledWith('dark');
  });

  it('hides Apparence tab when inspecting another user account', async () => {
    await configureTestingModule({}, { id: 'user-2' });

    const fixture: ComponentFixture<UserDetailsComponent> = TestBed.createComponent(UserDetailsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isSelfProfile()).toBeFalse();
    expect(fixture.nativeElement.textContent).not.toContain("Apparence de l'interface");
  });

  it('displays memberFullName in header and separates Permissions fines tab', async () => {
    await configureTestingModule({}, { id: 'user-2' }, { tab: 'permissions' });
    userServiceSpy.getUserById.and.returnValue(
      of({
        status: 'OK',
        result: 'SUCCESS',
        error: null,
        data: buildUserDto({
          id: 'user-2',
          username: 'amina.diallo@aemud.org',
          memberFullName: 'Amina Diallo',
          sectionScope: 'FEMININE',
        }),
      })
    );

    const fixture: ComponentFixture<UserDetailsComponent> = TestBed.createComponent(UserDetailsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.activeTab()).toBe('permissions');
    const html = fixture.nativeElement.textContent as string;
    expect(html).toContain('Amina Diallo');
    expect(html).toContain('Permissions fines');
    expect(roleServiceSpy.getPermissions).not.toHaveBeenCalled();
  });

  it('displays error state with retry when catalog fetch fails for authorized viewer', async () => {
    await configureTestingModule({}, { id: 'user-2' }, { tab: 'permissions' });
    const session = TestBed.inject(SessionService) as unknown as {
      hasPermission: (p: string) => boolean;
    };
    session.hasPermission = (p: string) => p === 'ROLE_READ';
    roleServiceSpy.getPermissions.and.returnValue(
      throwError(() => ({ status: 500, error: { message: 'Erreur serveur permissions' } }))
    );

    const fixture: ComponentFixture<UserDetailsComponent> = TestBed.createComponent(UserDetailsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(roleServiceSpy.getPermissions).toHaveBeenCalled();
    expect(component.permissionsError()).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les permissions');
  });
});
