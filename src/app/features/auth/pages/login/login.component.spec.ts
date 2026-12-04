import {HttpErrorResponse} from '@angular/common/http';
import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {of, throwError} from 'rxjs';
import {SessionService} from '../../../../core/services/session.service';
import {AemudTheme, ThemeService} from '../../../../core/services/theme.service';
import {ToastService} from '../../../../core/services/toast.service';
import {AuthLayoutComponent} from '../../layout/auth-layout/auth-layout.component';
import {ImagePanelComponent} from '../../layout/image-panel/image-panel.component';
import {AuthHttpService} from '../../services/auth-http.service';
import {LoginComponent} from './login.component';

describe('Auth UI & LoginComponent', () => {
  let themeSignal: ReturnType<typeof signal<AemudTheme>>;
  let toggleThemeSpy: jasmine.Spy;
  let authHttpSpy: jasmine.SpyObj<AuthHttpService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    themeSignal = signal<AemudTheme>('light');
    toggleThemeSpy = jasmine.createSpy('toggleTheme').and.callFake(() => {
      themeSignal.update((t) => (t === 'light' ? 'dark' : 'light'));
    });
    authHttpSpy = jasmine.createSpyObj<AuthHttpService>('AuthHttpService', ['login', 'getMe']);
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', [
      'validationWarning',
      'error',
      'info',
      'success',
    ]);
  });

  describe('LoginComponent', () => {
    let fixture: ComponentFixture<LoginComponent>;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [LoginComponent],
        providers: [
          provideRouter([]),
          { provide: AuthHttpService, useValue: authHttpSpy },
          {
            provide: SessionService,
            useValue: {
              getRoleLabel: () => 'Bureau',
              getSectionLabel: () => 'Global',
              getDefaultLandingRoute: () => '/accueil',
            },
          },
          { provide: ToastService, useValue: toastSpy },
          {
            provide: ThemeService,
            useValue: { theme: themeSignal, toggleTheme: toggleThemeSpy },
          },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(LoginComponent);
      fixture.detectChanges();
    });

    it('renders the horizontal AEMUD logo matching active theme without square distortion', () => {
      const img = fixture.nativeElement.querySelector('app-auth-brand-logo img') as HTMLImageElement;
      expect(img).toBeTruthy();
      expect(img.getAttribute('src')).toBe('assets/background/logo_aemud_Plan_de_travail_1.png');
      expect(img.classList.contains('w-auto')).toBeTrue();

      themeSignal.set('dark');
      fixture.detectChanges();
      expect(img.getAttribute('src')).toBe('assets/background/logo_aemud_dark.png');
    });

    it('shows inline auth alert on login error and clears it when credentials change', () => {
      authHttpSpy.login.and.returnValue(
        throwError(() => new HttpErrorResponse({ status: 401, error: { message: 'Identifiants invalides' } }))
      );

      fixture.componentInstance.formGroup.setValue({ username: 'ali', password: 'wrong' });
      fixture.componentInstance.handleLogin();
      fixture.detectChanges();

      const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
      expect(alert).toBeTruthy();
      expect(alert?.textContent).toContain('Identifiants invalides');

      fixture.componentInstance.formGroup.patchValue({ password: 'updated' });
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    it('navigates to default landing route on valid login', () => {
      const router = TestBed.inject(Router);
      const navSpy = spyOn(router, 'navigateByUrl');
      authHttpSpy.login.and.returnValue(of({ status: 'OK', result: 'SUCCESS', error: null, data: {} }));
      authHttpSpy.getMe.and.returnValue(
        of({
          id: '1',
          username: 'moussa',
          locked: false,
          forcePasswordChange: false,
          memberId: 'm1',
          sectionScope: 'GLOBAL',
          roles: [],
          permissions: [],
        })
      );

      fixture.componentInstance.formGroup.setValue({ username: 'moussa', password: 'secret' });
      fixture.componentInstance.handleLogin();

      expect(navSpy).toHaveBeenCalledWith('/accueil');
    });
  });

  describe('AuthLayoutComponent & ImagePanelComponent', () => {
    it('renders institutional pillars, aemud.com links, and toggles theme cleanly', async () => {
      await TestBed.configureTestingModule({
        imports: [AuthLayoutComponent, ImagePanelComponent],
        providers: [
          provideRouter([]),
          {
            provide: ThemeService,
            useValue: { theme: themeSignal, toggleTheme: toggleThemeSpy },
          },
        ],
      }).compileComponents();

      const layoutFixture = TestBed.createComponent(AuthLayoutComponent);
      layoutFixture.detectChanges();

      const rootEl = layoutFixture.nativeElement as HTMLElement;
      expect(rootEl.querySelector('a[href="https://aemud.com/"]')).toBeTruthy();
      expect(rootEl.textContent).toContain('Foi & Éthique');
      expect(rootEl.textContent).toContain('Solidarité & Excellence');
      expect(rootEl.textContent).toContain('Religion');
      expect(rootEl.textContent).toContain('Apprentissage de la religion selon le Coran et la Sunnah');
      expect(rootEl.textContent).toContain('Social');
      expect(rootEl.textContent).toContain('Organiser des campagnes de charité');
      expect(rootEl.textContent).toContain('Pédagogique');
      expect(rootEl.textContent).toContain('Partenariats');

      const themeBtns = rootEl.querySelectorAll('button[aria-label*="mode"]');
      expect(themeBtns.length).toBeGreaterThan(0);
      (themeBtns[0] as HTMLButtonElement).click();
      expect(toggleThemeSpy).toHaveBeenCalledTimes(1);

      expect(rootEl.querySelectorAll('header').length).toBe(1);
      expect(rootEl.querySelectorAll('app-image-panel .rounded-2xl').length).toBe(1);
      expect(rootEl.querySelector('.auth-geo-pattern')).toBeNull();
      expect(rootEl.querySelector('img[src="assets/background/aemud-site-hero.png"]')).toBeTruthy();
    });
  });
});
