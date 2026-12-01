import {DatePipe, NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {Router} from '@angular/router';
import {
  LucideArchive,
  LucideArrowRight,
  LucideCalendarRange,
  LucideClock,
  LucideEye,
  LucideHourglass,
  LucideLayers,
  LucideLayoutGrid,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideTrash,
  LucideX,
  LucideZap,
} from '@lucide/angular';
import {of} from 'rxjs';
import {catchError, finalize, map} from 'rxjs/operators';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCardComponent,
  UiControlDirective,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiModalComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {MandateModel, PeriodeMandatDto} from '../../models/mandate.model';
import {PhaseModel} from '../../models/phase.model';
import {MandateHttpService} from '../../services/mandate-http.service';
import {diffDaysInclusive} from '../../utils/mandate-date.utils';

export type MandatFilterTab = 'ALL' | 'ACTIVE' | 'DRAFT_UPCOMING' | 'ARCHIVED';
export type MandatSortMode = 'date-desc' | 'date-asc' | 'name-asc';

export interface MandatTimeStats {
  totalDays: number;
  elapsedDays: number;
  remainingDays: number;
  progressPct: number;
}

@Component({
  selector: 'app-periode-mandat-list',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiSectionComponent,
    UiCardComponent,
    UiControlDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiEmptyStateComponent,
    UiModalComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucidePlus,
    LucideLayoutGrid,
    LucideZap,
    LucideHourglass,
    LucideArchive,
    LucideCalendarRange,
    LucideClock,
    LucideLayers,
    LucideEye,
    LucidePencil,
    LucideTrash,
    LucideRotateCcw,
    LucideSearch,
    LucideX,
    LucideArrowRight,
  ],
  templateUrl: './periode-mandat-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./periode-mandat-list.component.scss'],
})
export class PeriodeMandatListComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  readonly isGlobalScope = this.sessionService.isGlobalScope();
  readonly canManageMandates = this.sessionService.canManageMandates();
  readonly allMandats = signal<MandateModel[]>([]);
  readonly selectedTab = signal<MandatFilterTab>('ALL');
  readonly searchTerm = signal('');
  readonly sortMode = signal<MandatSortMode>('date-desc');

  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly isActivatingId = signal<string | null>(null);
  readonly isDeleting = signal(false);
  readonly isDeleteModalOpen = signal(false);
  readonly mandatToDelete = signal<PeriodeMandatDto | null>(null);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Gestion' },
    { label: 'Mandats' },
  ];

  readonly statusTabs: { value: MandatFilterTab; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    { value: 'ACTIVE', label: 'Actif' },
    { value: 'DRAFT_UPCOMING', label: 'Brouillons & À venir' },
    { value: 'ARCHIVED', label: 'Archivés' },
  ];

  readonly activeMandat = computed(
    () => this.allMandats().find(m => this.isMandateActive(m)) ?? null
  );

  readonly filteredMandats = computed(() => {
    let result = [...this.allMandats()];
    const tab = this.selectedTab();

    if (tab === 'ACTIVE') {
      result = result.filter(m => this.isMandateActive(m));
    } else if (tab === 'DRAFT_UPCOMING') {
      result = result.filter(m => this.isDraftOrUpcoming(m));
    } else if (tab === 'ARCHIVED') {
      result = result.filter(
        m => m.status === 'CLOSED_ARCHIVED' || (!this.isMandateActive(m) && !this.isDraftOrUpcoming(m))
      );
    }

    const term = this.searchTerm().toLowerCase().trim();
    if (term) {
      result = result.filter(m => {
        const nomMatches = m.nom ? m.nom.toLowerCase().includes(term) : false;
        const sloganMatches = m.slogan ? m.slogan.toLowerCase().includes(term) : false;
        const phaseMatches = m.phases ? m.phases.some(p => p.nom && p.nom.toLowerCase().includes(term)) : false;
        return nomMatches || sloganMatches || phaseMatches;
      });
    }

    const mode = this.sortMode();
    result.sort((a, b) => {
      if (mode === 'name-asc') {
        return (a.nom || '').localeCompare(b.nom || '', 'fr');
      }
      const da = this.dateArrayToString(a.dateDebut);
      const db = this.dateArrayToString(b.dateDebut);
      return mode === 'date-asc' ? da.localeCompare(db) : db.localeCompare(da);
    });

    return result;
  });

  /**
   * Mandat actif mis en avant en carte « Hero » sur les vues Tous et Actif.
   */
  readonly heroMandat = computed<MandateModel | null>(() => {
    const tab = this.selectedTab();
    if (tab !== 'ALL' && tab !== 'ACTIVE') return null;
    return this.filteredMandats().find(m => this.isMandateActive(m)) ?? null;
  });

  /**
   * Cartes affichées dans la grille (hors mandat actif déjà affiché en Hero).
   */
  readonly gridMandats = computed<MandateModel[]>(() => {
    const hero = this.heroMandat();
    const list = this.filteredMandats();
    return hero ? list.filter(m => m.id !== hero.id) : list;
  });

  readonly showGroupedSections = computed<boolean>(
    () => this.selectedTab() === 'ALL' && !this.searchTerm().trim()
  );

  readonly draftUpcomingGridMandats = computed<MandateModel[]>(() =>
    this.gridMandats().filter(m => this.isDraftOrUpcoming(m))
  );

  readonly archivedGridMandats = computed<MandateModel[]>(() =>
    this.gridMandats().filter(m => !this.isDraftOrUpcoming(m))
  );

  private readonly mandateHttpService = inject(MandateHttpService);
  private readonly appStateService = inject(AppStateService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  ngOnInit(): void {
    this.loadPeriodeMandats();
  }

  loadPeriodeMandats(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this.mandateHttpService
      .getAllMandates()
      .pipe(
        map(response => response.data || []),
        finalize(() => this.isLoading.set(false)),
        catchError((err: unknown) => {
          this.toast.fromApiError(err, 'Erreur lors de la récupération des périodes de mandat.');
          this.hasError.set(true);
          return of([]);
        })
      )
      .subscribe(mandats => {
        this.allMandats.set(mandats);
      });
  }

  setFilterTab(tab: MandatFilterTab): void {
    this.selectedTab.set(tab);
  }

  onTabChange(tabId: string): void {
    this.setFilterTab(tabId as MandatFilterTab);
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
  }

  onSortModeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.sortMode.set(select.value as MandatSortMode);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  resetViewFilters(): void {
    this.searchTerm.set('');
    this.selectedTab.set('ALL');
  }

  isMandateActive(mandat: MandateModel): boolean {
    return mandat.status === 'ACTIVE' || Boolean(mandat.estActif);
  }

  isDraftOrUpcoming(mandat: MandateModel): boolean {
    return mandat.status === 'DRAFT' || mandat.status === 'UPCOMING';
  }

  getActivePhase(mandat: MandateModel): PhaseModel | null {
    if (!mandat.phases || mandat.phases.length === 0) return null;
    return (
      mandat.phases.find(p => {
        const s = p.status?.toUpperCase();
        return s === 'CURRENT' || s === 'ACTIVE' || s === 'EXTENDED';
      }) ?? null
    );
  }

  getMandatTimeStats(mandat: MandateModel): MandatTimeStats {
    const startIso = this.dateArrayToString(mandat.dateDebut);
    const endIso = this.dateArrayToString(mandat.dateFin);
    const totalDays = diffDaysInclusive(startIso, endIso);
    if (totalDays <= 0) {
      return { totalDays: 0, elapsedDays: 0, remainingDays: 0, progressPct: 0 };
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (todayIso < startIso) {
      return { totalDays, elapsedDays: 0, remainingDays: totalDays, progressPct: 0 };
    }
    if (todayIso > endIso) {
      return { totalDays, elapsedDays: totalDays, remainingDays: 0, progressPct: 100 };
    }
    const elapsedDays = Math.min(totalDays, Math.max(1, diffDaysInclusive(startIso, todayIso)));
    const remainingDays = Math.max(0, totalDays - elapsedDays);
    const progressPct = Math.round((elapsedDays / totalDays) * 100);
    return { totalDays, elapsedDays, remainingDays, progressPct };
  }

  getTabCount(tab: MandatFilterTab): number {
    const mandats = this.allMandats();
    switch (tab) {
      case 'ALL':
        return mandats.length;
      case 'ACTIVE':
        return mandats.filter(m => this.isMandateActive(m)).length;
      case 'DRAFT_UPCOMING':
        return mandats.filter(m => this.isDraftOrUpcoming(m)).length;
      case 'ARCHIVED':
        return mandats.filter(
          m => m.status === 'CLOSED_ARCHIVED' || (!this.isMandateActive(m) && !this.isDraftOrUpcoming(m))
        ).length;
      default:
        return 0;
    }
  }

  getMandatStatusBadge(mandat: PeriodeMandatDto): { label: string; variant: UiBadgeVariant } {
    const status = mandat.status || (mandat.estActif ? 'ACTIVE' : 'CLOSED_ARCHIVED');
    switch (status) {
      case 'ACTIVE':
        return { label: 'Mandat Actif', variant: 'success' };
      case 'DRAFT':
        return { label: 'Brouillon', variant: 'warning' };
      case 'UPCOMING':
        return { label: 'À venir', variant: 'info' };
      case 'CLOSED_ARCHIVED':
      default:
        return { label: 'Archivé', variant: 'neutral' };
    }
  }

  getPhaseStatusBadge(phase: PhaseModel): { label: string; variant: UiBadgeVariant } {
    const s = phase.status ? phase.status.toUpperCase() : 'FUTURE';
    switch (s) {
      case 'CURRENT':
      case 'ACTIVE':
        return { label: 'En cours', variant: 'success' };
      case 'EXTENDED':
        return { label: 'Prolongée', variant: 'brand' };
      case 'CLOSED':
      case 'PASSED':
        return { label: 'Clôturée', variant: 'neutral' };
      case 'FUTURE':
      case 'PLANNED':
      default:
        return { label: 'À venir', variant: 'info' };
    }
  }

  goToAdd(): void {
    this.router.navigate(['/mandats', 'add']);
  }

  goToEdit(periodeMandatId: string, event?: Event): void {
    event?.stopPropagation();
    this.router.navigate(['/mandats', 'edit', periodeMandatId]);
  }

  goToDetail(mandat: MandateModel | string, event?: Event): void {
    event?.stopPropagation();
    const id = typeof mandat === 'string' ? mandat : mandat.id;
    this.router.navigate(['/mandats', id]);
  }

  activateMandat(mandat: MandateModel, event: Event): void {
    event.stopPropagation();
    if (mandat.status === 'ACTIVE' || mandat.estActif) return;

    this.isActivatingId.set(mandat.id);
    this.mandateHttpService.activateMandate(mandat.id).subscribe({
      next: res => {
        this.isActivatingId.set(null);
        this.toast.success(`Le mandat "${mandat.nom}" est désormais le mandat actif.`);
        if (res.data) {
          this.appStateService.setSelectedMandat(res.data);
        }
        this.loadPeriodeMandats();
      },
      error: (err: unknown) => {
        this.isActivatingId.set(null);
        this.toast.fromApiError(err, "Impossible d'activer ce mandat.");
      },
    });
  }

  openDeleteModal(mandat: PeriodeMandatDto, event: Event): void {
    event.stopPropagation();
    this.mandatToDelete.set(mandat);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
    this.mandatToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.mandatToDelete();
    if (!target) return;

    this.isDeleting.set(true);
    this.mandateHttpService.deleteMandate(target.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.toast.success(`Le mandat "${target.nom}" a été supprimé avec succès.`);
        this.closeDeleteModal();
        this.loadPeriodeMandats();
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.toast.fromApiError(err, 'Erreur lors de la suppression du mandat.');
        this.closeDeleteModal();
      },
    });
  }

  dateArrayToString(dateValue: [number, number, number] | number[] | string | null | undefined): string {
    if (!dateValue) return '';
    if (typeof dateValue === 'string') return dateValue.slice(0, 10);
    if (!Array.isArray(dateValue) || dateValue.length < 3) return '';
    const [year, month, day] = dateValue;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}
