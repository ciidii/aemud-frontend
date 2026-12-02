import {AsyncPipe, Location} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterLink, RouterOutlet} from '@angular/router';
import {
  LucideArrowLeft,
  LucideCalendar,
  LucideCheck,
  LucideChevronDown,
  LucideChevronRight,
  LucideClock,
  LucideLayers,
  LucideMenu,
  LucidePauseCircle,
  LucidePlayCircle,
} from '@lucide/angular';
import {catchError, EMPTY, filter, Observable, switchMap} from 'rxjs';
import {SectionScope} from '../../../core/models/user.model';
import {AppStateService} from '../../../core/services/app-state.service';
import {SessionService} from '../../../core/services/session.service';
import {AuthHttpService} from '../../../features/auth/services/auth-http.service';
import {PeriodeMandatDto,} from '../../../features/configuration/periode-mandat/models/periode-mandat.model';
import {
  PeriodeMandatHttpService,
} from '../../../features/configuration/periode-mandat/services/periode-mandat-http.service';
import {SidebarService} from '../../services/sidebar.service';
import {UiBreadcrumbItem} from '../../ui/card/ui-page-header.component';
import {AsideBareComponent} from '../aside-bare/aside-bare.component';
import {MobileBottomNavComponent} from '../mobile-bottom-nav/mobile-bottom-nav.component';

interface GlobalHeaderBackTarget {
  route: string;
  label: string;
}

@Component({
  selector: 'app-layout',
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    AsyncPipe,
    AsideBareComponent,
    MobileBottomNavComponent,
    LucideArrowLeft,
    LucideChevronRight,
    LucideMenu,
    LucideCalendar,
    LucideChevronDown,
    LucideCheck,
    LucidePlayCircle,
    LucidePauseCircle,
    LucideClock,
    LucideLayers,
  ],
})
export class LayoutComponent implements OnInit {
  private readonly elementRef = inject(ElementRef);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly sidebarService = inject(SidebarService);
  private readonly sessionService = inject(SessionService);
  private readonly authService = inject(AuthHttpService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mandatHttpService = inject(PeriodeMandatHttpService);
  private readonly appStateService = inject(AppStateService);

  readonly isSidebarOpen$: Observable<boolean> = this.sidebarService.isOpen$;
  readonly isMobileOpen$: Observable<boolean> = this.sidebarService.isMobileOpen$;
  readonly mandats$: Observable<PeriodeMandatDto[]> = this.appStateService.mandats$;
  readonly activeMandat$: Observable<PeriodeMandatDto | null> = this.appStateService.activeMandat$;

  readonly isMandatDropdownOpen = signal(false);
  readonly isSectionDropdownOpen = signal(false);
  readonly currentUrl = signal<string>(this.router.url);
  private readonly inAppHistory = signal<string[]>([this.router.url]);

  readonly sectionScope = this.sessionService.sectionScope;
  readonly isGlobalScope = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.isGlobalScope();
  });
  readonly selectedSection = this.appStateService.selectedSection;
  readonly scopeMeta = computed(() => this.sessionService.scopeMeta());
  readonly sectionOptions: { value: SectionScope; label: string; shortLabel: string }[] = [
    { value: 'GLOBAL', label: 'Toutes sections', shortLabel: 'Toutes' },
    { value: 'MASCULINE', label: 'Section Masculine', shortLabel: 'Masc.' },
    { value: 'FEMININE', label: 'Section Féminine', shortLabel: 'Fém.' },
  ];
  readonly selectedSectionLabel = computed(() => {
    const current = this.selectedSection();
    return this.sectionOptions.find(opt => opt.value === current)?.label ?? 'Toutes sections';
  });
  readonly selectedSectionShortLabel = computed(() => {
    const current = this.selectedSection();
    return this.sectionOptions.find(opt => opt.value === current)?.shortLabel ?? 'Toutes';
  });
  readonly defaultLandingRoute = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.getDefaultLandingRoute();
  });

  readonly headerNavigation = computed<{
    breadcrumbs: UiBreadcrumbItem[];
    backTarget: GlobalHeaderBackTarget | null;
  }>(() => this.resolveHeaderNavigation(this.currentUrl(), this.defaultLandingRoute()));

  readonly breadcrumbs = computed(() => this.headerNavigation().breadcrumbs);
  readonly backTarget = computed(() => this.headerNavigation().backTarget);
  readonly canGoBack = computed(
    () => !!this.backTarget() || this.inAppHistory().length > 1
  );
  readonly backTooltip = computed(
    () => this.backTarget()?.label ?? (this.inAppHistory().length > 1 ? 'Page précédente' : 'Aucun retour disponible')
  );

  constructor() {
    effect(() => {
      const user = this.sessionService.currentUser();
      if (!user) return;
      if (!this.sessionService.isGlobalScope()) {
        this.appStateService.setSelectedSection(this.sessionService.getSectionScope());
      }
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(event => {
        const nextUrl = event.urlAfterRedirects || event.url;
        this.currentUrl.set(nextUrl);
        this.inAppHistory.update(history => {
          if (history[history.length - 1] === nextUrl) {
            return history;
          }
          return [...history.slice(-19), nextUrl];
        });
        this.isMandatDropdownOpen.set(false);
        this.isSectionDropdownOpen.set(false);
      });
  }

  openMobileSidebar(): void {
    this.sidebarService.openMobile();
  }

  closeMobileSidebar(): void {
    this.sidebarService.closeMobile();
  }

  goBack(): void {
    const history = this.inAppHistory();
    const target = this.backTarget();

    if (history.length > 1) {
      this.inAppHistory.update(items => items.slice(0, -1));
      this.location.back();
      return;
    }

    if (target) {
      this.router.navigateByUrl(target.route);
    }
  }

  getActivePhaseLabel(mandat: PeriodeMandatDto): string | null {
    const activePhase = mandat.phases?.find(
      p => p.status === 'CURRENT' || p.status === 'EXTENDED'
    );
    return activePhase?.nom ?? null;
  }

  toggleMandatDropdown(event: Event): void {
    event.stopPropagation();
    this.isSectionDropdownOpen.set(false);
    this.isMandatDropdownOpen.update(v => !v);
  }

  toggleSectionDropdown(event: Event): void {
    event.stopPropagation();
    this.isMandatDropdownOpen.set(false);
    this.isSectionDropdownOpen.update(v => !v);
  }

  onSectionChange(section: SectionScope): void {
    if (!this.isGlobalScope()) return;
    this.appStateService.setSelectedSection(section);
    this.isSectionDropdownOpen.set(false);
  }

  onMandatChange(mandat: PeriodeMandatDto): void {
    this.mandatHttpService.getPeriodeMandatById(mandat.id).subscribe(response => {
      if (response.data) {
        this.appStateService.setSelectedMandat(response.data);
      }
    });
    this.isMandatDropdownOpen.set(false);
  }

  getPeriodeStatus(mandat: PeriodeMandatDto): 'PASSED' | 'CURRENT' | 'FUTURE' {
    if (mandat.estActif || mandat.status === 'ACTIVE') {
      return 'CURRENT';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [year, month, day] = mandat.dateFin ?? [];
    const endDate = year ? new Date(year, month - 1, day) : new Date(NaN);

    if (endDate < today) {
      return 'PASSED';
    }
    return 'FUTURE';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const switcher = this.elementRef.nativeElement.querySelector('.header-mandat-switcher');
    if (switcher && !switcher.contains(event.target as Node)) {
      this.isMandatDropdownOpen.set(false);
    }
    const sectionSwitcher = this.elementRef.nativeElement.querySelector('.header-section-dropdown');
    if (sectionSwitcher && !sectionSwitcher.contains(event.target as Node)) {
      this.isSectionDropdownOpen.set(false);
    }
  }

  ngOnInit(): void {
    if (this.sessionService.getCurrentUser()) {
      this.authService
        .getMe()
        .pipe(
          catchError(() => EMPTY),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe();
    }

    this.mandatHttpService
      .getAllPeriodeMandats()
      .pipe(
        switchMap(response => {
          if (response.data) {
            this.appStateService.setMandats(response.data);
            const activeMandat = response.data.find(m => m.estActif || m.status === 'ACTIVE');
            if (activeMandat) {
              return this.mandatHttpService.getPeriodeMandatById(activeMandat.id);
            }
          }
          return [];
        })
      )
      .subscribe(activeMandatWithPhases => {
        if (activeMandatWithPhases && activeMandatWithPhases.data) {
          this.appStateService.setSelectedMandat(activeMandatWithPhases.data);
        }
      });
  }

  private resolveHeaderNavigation(
    rawUrl: string,
    defaultLanding: string
  ): { breadcrumbs: UiBreadcrumbItem[]; backTarget: GlobalHeaderBackTarget | null } {
    const [path, queryString = ''] = rawUrl.split('?');
    const query = new URLSearchParams(queryString);

    if (path === '/' || path.startsWith('/accueil')) {
      return {
        breadcrumbs: [{label: 'Accueil Bureau'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/members/register-form')) {
      return {
        breadcrumbs: [{label: 'Membres', link: '/members/list-members'}, {label: 'Enrôlement'}],
        backTarget: {route: '/members/list-members', label: "Retour à l'annuaire"},
      };
    }

    if (path.startsWith('/members/reregister')) {
      return {
        breadcrumbs: [{label: 'Membres', link: '/members/list-members'}, {label: 'Réinscription'}],
        backTarget: {route: '/members/list-members', label: "Retour à l'annuaire"},
      };
    }

    if (path.startsWith('/members/details/')) {
      return {
        breadcrumbs: [{label: 'Membres', link: '/members/list-members'}, {label: 'Fiche membre'}],
        backTarget: {route: '/members/list-members', label: "Retour à l'annuaire"},
      };
    }

    if (path.startsWith('/members/dashboard')) {
      return {
        breadcrumbs: [{label: 'Membres', link: '/members/list-members'}, {label: 'Statistiques'}],
        backTarget: {route: '/members/list-members', label: "Retour à l'annuaire"},
      };
    }

    if (path.startsWith('/members')) {
      return {
        breadcrumbs: [{label: 'Membres'}, {label: 'Annuaire'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/mandats/add')) {
      return {
        breadcrumbs: [{label: 'Mandats', link: '/mandats/list'}, {label: 'Nouveau mandat'}],
        backTarget: {route: '/mandats/list', label: 'Retour aux mandats'},
      };
    }

    if (path.startsWith('/mandats/edit/')) {
      return {
        breadcrumbs: [{label: 'Mandats', link: '/mandats/list'}, {label: 'Modifier le mandat'}],
        backTarget: {route: '/mandats/list', label: 'Retour aux mandats'},
      };
    }

    if (path.startsWith('/mandats/phases/edit/') || path.startsWith('/phases')) {
      return {
        breadcrumbs: [{label: 'Mandats', link: '/mandats/list'}, {label: 'Édition de phase'}],
        backTarget: {route: '/mandats/list', label: 'Retour aux mandats'},
      };
    }

    if (path.startsWith('/mandats/') && !path.startsWith('/mandats/list')) {
      return {
        breadcrumbs: [{label: 'Mandats', link: '/mandats/list'}, {label: 'Détails du mandat'}],
        backTarget: {route: '/mandats/list', label: 'Retour aux mandats'},
      };
    }

    if (path.startsWith('/mandats')) {
      return {
        breadcrumbs: [{label: 'Mandats'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/organisation')) {
      return {
        breadcrumbs: [{label: 'Organisation'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/configurations')) {
      const tab = query.get('tab');
      const tabLabels: Record<string, string> = {
        forms: "Formulaire d'inscription",
        settings: 'Frais & Paiements',
        email: 'Service Email',
      };
      if (tab && tabLabels[tab]) {
        return {
          breadcrumbs: [{label: 'Paramétrage', link: '/configurations'}, {label: tabLabels[tab]}],
          backTarget: {route: '/configurations', label: 'Retour au paramétrage'},
        };
      }
      return {
        breadcrumbs: [{label: 'Paramétrage'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/users/add')) {
      const isEdit = /^\/users\/add\/[^/]+/.test(path);
      return {
        breadcrumbs: [
          {label: 'Utilisateurs & Accès', link: '/users'},
          {label: isEdit ? 'Modifier utilisateur' : 'Nouvel utilisateur'},
        ],
        backTarget: {route: '/users', label: 'Retour aux utilisateurs'},
      };
    }

    if (path.startsWith('/users/details/')) {
      return {
        breadcrumbs: [{label: 'Utilisateurs & Accès', link: '/users'}, {label: 'Détails utilisateur'}],
        backTarget: {route: '/users', label: 'Retour aux utilisateurs'},
      };
    }

    if (path.startsWith('/users')) {
      const tab = query.get('tab');
      if (tab === 'roles') {
        return {
          breadcrumbs: [{label: 'Utilisateurs & Accès', link: '/users'}, {label: 'Rôles'}],
          backTarget: {route: '/users', label: 'Retour aux utilisateurs'},
        };
      }
      if (tab === 'permissions') {
        return {
          breadcrumbs: [{label: 'Utilisateurs & Accès', link: '/users'}, {label: 'Catalogue des permissions'}],
          backTarget: {route: '/users', label: 'Retour aux utilisateurs'},
        };
      }
      return {
        breadcrumbs: [{label: 'Utilisateurs & Accès'}],
        backTarget: null,
      };
    }

    if (path.startsWith('/profile') || path.startsWith('/mon-espace')) {
      return {
        breadcrumbs: [{label: 'Mon Espace'}],
        backTarget: defaultLanding !== '/profile' ? {route: defaultLanding, label: 'Retour'} : null,
      };
    }

    return {
      breadcrumbs: [{label: 'AEMUD'}],
      backTarget: null,
    };
  }
}
