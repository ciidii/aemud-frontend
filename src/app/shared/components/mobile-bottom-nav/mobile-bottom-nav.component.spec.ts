import {Component, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {SessionService} from '../../../core/services/session.service';
import {SidebarService} from '../../services/sidebar.service';
import {MobileBottomNavComponent} from './mobile-bottom-nav.component';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('MobileBottomNavComponent', () => {
  let fixture: ComponentFixture<MobileBottomNavComponent>;
  let router: Router;
  let openMobileSpy: jasmine.Spy;
  let sessionMock: {
    currentUser: ReturnType<typeof signal<null>>;
    canAccessMembers: jasmine.Spy;
    canCreateMember: jasmine.Spy;
    canAccessMandates: jasmine.Spy;
    canAccessOrganisation: jasmine.Spy;
    canManageUsers: jasmine.Spy;
    canManageRoles: jasmine.Spy;
    canAccessConfigurations: jasmine.Spy;
  };

  beforeEach(async () => {
    openMobileSpy = jasmine.createSpy('openMobile');
    sessionMock = {
      currentUser: signal(null),
      canAccessMembers: jasmine.createSpy('canAccessMembers').and.returnValue(true),
      canCreateMember: jasmine.createSpy('canCreateMember').and.returnValue(true),
      canAccessMandates: jasmine.createSpy('canAccessMandates').and.returnValue(true),
      canAccessOrganisation: jasmine.createSpy('canAccessOrganisation').and.returnValue(true),
      canManageUsers: jasmine.createSpy('canManageUsers').and.returnValue(true),
      canManageRoles: jasmine.createSpy('canManageRoles').and.returnValue(true),
      canAccessConfigurations: jasmine.createSpy('canAccessConfigurations').and.returnValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [MobileBottomNavComponent],
      providers: [
        provideRouter([
          { path: 'accueil', component: DummyRouteComponent },
          {
            path: 'members',
            children: [
              { path: '', redirectTo: 'list-members', pathMatch: 'full' },
              { path: 'list-members', component: DummyRouteComponent },
              { path: 'dashboard', component: DummyRouteComponent },
              { path: 'details/:id', component: DummyRouteComponent },
              { path: 'register-form', component: DummyRouteComponent },
              { path: 'reregister/:id', component: DummyRouteComponent },
            ],
          },
          { path: 'mandats', component: DummyRouteComponent },
          { path: 'organisation', component: DummyRouteComponent },
          { path: 'users', component: DummyRouteComponent },
          { path: 'configurations', component: DummyRouteComponent },
        ]),
        {
          provide: SidebarService,
          useValue: { openMobile: openMobileSpy },
        },
        {
          provide: SessionService,
          useValue: sessionMock,
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(MobileBottomNavComponent);
  });

  it('shows only the primary Gestion sidebar links plus Plus, keeping Administration in drawer', () => {
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    const drawerBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Ouvrir le menu complet"]'
    ) as HTMLButtonElement | null;

    expect(links.length).toBe(4);
    expect(drawerBtn).toBeTruthy();
    expect(fixture.componentInstance.navItems().map((item) => item.route)).toEqual([
      '/accueil',
      '/members',
      '/mandats',
      '/organisation',
    ]);
  });

  it('shows Enrôlement only when member read access is absent and create access is granted', () => {
    sessionMock.canAccessMembers.and.returnValue(false);
    sessionMock.canCreateMember.and.returnValue(true);
    sessionMock.canAccessMandates.and.returnValue(false);
    sessionMock.canAccessOrganisation.and.returnValue(false);

    fixture.detectChanges();

    expect(fixture.componentInstance.navItems().map((item) => item.route)).toEqual([
      '/accueil',
      '/members/register-form',
    ]);
  });

  it('highlights active route across primary sections including subroutes', async () => {
    fixture.detectChanges();
    for (const [url, expectedLabel] of [
      ['/accueil', 'Accueil'],
      ['/members/list-members', 'Membres'],
      ['/members/details/42', 'Membres'],
      ['/mandats', 'Mandats'],
      ['/organisation', 'Organisation'],
    ]) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const active = fixture.nativeElement.querySelector('a[aria-current="page"]') as HTMLAnchorElement | null;
      expect(active).toBeTruthy();
      expect(active?.getAttribute('aria-label')).toBe(expectedLabel);
    }
  });

  it('triggers mobile sidebar drawer when pressing Plus', () => {
    fixture.detectChanges();
    const moreBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Ouvrir le menu complet"]'
    ) as HTMLButtonElement;
    moreBtn.click();
    expect(openMobileSpy).toHaveBeenCalledTimes(1);
  });
});
