import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of} from 'rxjs';
import {Role, UserModel} from '../../../core/models/user.model';
import {SessionService} from '../../../core/services/session.service';
import {AuthHttpService} from '../../../features/auth/services/auth-http.service';
import {SidebarService} from '../../services/sidebar.service';
import {AsideBareComponent} from './aside-bare.component';

describe('AsideBareComponent brand header', () => {
  let fixture: ComponentFixture<AsideBareComponent>;

  beforeEach(async () => {
    const mockUser: UserModel = {
      id: 'u-1',
      username: 'secretaire',
      locked: false,
      forcePasswordChange: false,
      memberId: 'm-1',
      sectionScope: 'GLOBAL',
      roles: [Role.SECRETAIRE_GENERAL],
      permissions: ['MEMBER_READ'],
    };

    await TestBed.configureTestingModule({
      imports: [AsideBareComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthHttpService,
          useValue: jasmine.createSpyObj<AuthHttpService>('AuthHttpService', ['logout']),
        },
        {
          provide: SidebarService,
          useValue: {
            isOpen$: of(true),
            isMobileOpen$: of(false),
            toggleCollapse: jasmine.createSpy('toggleCollapse'),
            closeMobile: jasmine.createSpy('closeMobile'),
            closeOnNavigate: jasmine.createSpy('closeOnNavigate'),
          },
        },
        {
          provide: SessionService,
          useValue: {
            currentUser: signal(mockUser),
            sectionScope: signal('GLOBAL' as const),
            scopeMeta: signal({
              scope: 'GLOBAL' as const,
              label: 'Vue Globale',
              shortLabel: 'Global',
              spaceTitle: 'Administration Centrale',
            }),
            getCurrentUser: () => mockUser,
            canAccessMembers: () => true,
            canCreateMember: () => true,
            canAccessMandates: () => true,
            canAccessOrganisation: () => true,
            canManageUsers: () => false,
            canManageRoles: () => false,
            canAccessConfigurations: () => false,
            getDefaultLandingRoute: () => '/accueil',
            getRoleLabel: () => 'Secrétaire Général',
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AsideBareComponent);
    fixture.detectChanges();
  });

  it('renders the full transparent AEMUD dark logo and square icon fallback in the header', () => {
    const fullImg = fixture.nativeElement.querySelector('img.logo-full') as HTMLImageElement | null;
    const compactImg = fixture.nativeElement.querySelector('.logo-badge img.logo-img') as HTMLImageElement | null;

    expect(fullImg).toBeTruthy();
    expect(fullImg!.getAttribute('src')).toBe('assets/background/logo_aemud_dark.png');
    expect(compactImg).toBeTruthy();
    expect(compactImg!.getAttribute('src')).toBe('assets/background/icone_Plan_de_travail_1.png');
    expect(fixture.nativeElement.querySelector('.app-name')).toBeNull();
  });

  it('blurs the collapse button on pointer click so the collapsed logo shows immediately', () => {
    const toggleBtn = fixture.nativeElement.querySelector('button.toggle-btn') as HTMLButtonElement;
    const blurSpy = spyOn(toggleBtn, 'blur');

    toggleBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));

    expect(blurSpy).toHaveBeenCalledTimes(1);
  });
});
