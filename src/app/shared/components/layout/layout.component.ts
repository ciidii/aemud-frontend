import {AsyncPipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {RouterLink, RouterOutlet} from '@angular/router';
import {
  LucideCalendar,
  LucideCheck,
  LucideChevronDown,
  LucideClock,
  LucideMenu,
  LucidePauseCircle,
  LucidePlayCircle,
} from '@lucide/angular';
import {Observable, switchMap} from 'rxjs';
import {AppStateService} from '../../../core/services/app-state.service';
import {SessionService} from '../../../core/services/session.service';
import {PeriodeMandatDto,} from '../../../features/configuration/periode-mandat/models/periode-mandat.model';
import {
  PeriodeMandatHttpService,
} from '../../../features/configuration/periode-mandat/services/periode-mandat-http.service';
import {SidebarService} from '../../services/sidebar.service';
import {AsideBareComponent} from '../aside-bare/aside-bare.component';
import {MobileBottomNavComponent} from '../mobile-bottom-nav/mobile-bottom-nav.component';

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
    LucideMenu,
    LucideCalendar,
    LucideChevronDown,
    LucideCheck,
    LucidePlayCircle,
    LucidePauseCircle,
    LucideClock,
  ],
})
export class LayoutComponent implements OnInit {
  private readonly elementRef = inject(ElementRef);
  private readonly sidebarService = inject(SidebarService);
  private readonly sessionService = inject(SessionService);
  private readonly mandatHttpService = inject(PeriodeMandatHttpService);
  private readonly appStateService = inject(AppStateService);

  readonly isSidebarOpen$: Observable<boolean> = this.sidebarService.isOpen$;
  readonly isMobileOpen$: Observable<boolean> = this.sidebarService.isMobileOpen$;
  readonly mandats$: Observable<PeriodeMandatDto[]> = this.appStateService.mandats$;
  readonly activeMandat$: Observable<PeriodeMandatDto | null> = this.appStateService.activeMandat$;

  readonly isMandatDropdownOpen = signal(false);
  readonly sectionScope = this.sessionService.sectionScope;
  readonly scopeMeta = computed(() => this.sessionService.scopeMeta());
  readonly defaultLandingRoute = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.getDefaultLandingRoute();
  });

  openMobileSidebar(): void {
    this.sidebarService.openMobile();
  }

  closeMobileSidebar(): void {
    this.sidebarService.closeMobile();
  }

  toggleMandatDropdown(event: Event): void {
    event.stopPropagation();
    this.isMandatDropdownOpen.update(v => !v);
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
  }

  ngOnInit(): void {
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
}
