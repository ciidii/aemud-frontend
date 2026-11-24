import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideArchive,
  LucideCalendar,
  LucideCalendarCheck,
  LucideCalendarRange,
  LucideCheck,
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
import { of } from 'rxjs';
import { catchError, finalize, map } from 'rxjs/operators';
import { AppStateService } from '../../../../core/services/app-state.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiDataTableComponent,
  UiDialogShellComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSortDirection,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
  UiToolbarComponent,
} from '../../../../shared/ui';
import { MandateModel, PeriodeMandatDto } from '../../models/mandate.model';
import { PhaseModel } from '../../models/phase.model';
import { MandateHttpService } from '../../services/mandate-http.service';

export type MandatFilterTab = 'ALL' | 'ACTIVE' | 'DRAFT_UPCOMING' | 'ARCHIVED';

@Component({
  selector: 'app-periode-mandat-list',
  imports: [
    FormsModule,
    DatePipe,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiToolbarComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiDialogShellComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucidePlus,
    LucideSearch,
    LucideX,
    LucideLayoutGrid,
    LucideZap,
    LucideHourglass,
    LucideArchive,
    LucideCalendar,
    LucideCalendarCheck,
    LucideCalendarRange,
    LucideLayers,
    LucideEye,
    LucidePencil,
    LucideTrash,
    LucideRotateCcw,
    LucideCheck,
  ],
  templateUrl: './periode-mandat-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./periode-mandat-list.component.scss'],
})
export class PeriodeMandatListComponent implements OnInit {
  readonly allMandats = signal<MandateModel[]>([]);
  readonly selectedTab = signal<MandatFilterTab>('ALL');
  readonly searchTerm = signal('');
  readonly sortColumn = signal<string>('dateDebut');
  readonly sortDirection = signal<UiSortDirection>('desc');

  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly isActivatingId = signal<string | null>(null);
  readonly isDeleting = signal(false);
  readonly isDeleteModalOpen = signal(false);
  readonly mandatToDelete = signal<PeriodeMandatDto | null>(null);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Gouvernance' },
    { label: 'Mandats' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'nom', label: 'Mandat', sortable: true },
    { key: 'periode', label: 'Période', sortable: true },
    { key: 'status', label: 'Statut' },
    { key: 'phases', label: 'Phases' },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  readonly statusTabs: { value: MandatFilterTab; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    { value: 'ACTIVE', label: 'Actif' },
    { value: 'DRAFT_UPCOMING', label: 'Brouillons & À venir' },
    { value: 'ARCHIVED', label: 'Archivés' },
  ];

  readonly activeMandat = computed(
    () => this.allMandats().find(m => m.status === 'ACTIVE' || m.estActif) ?? null
  );

  readonly filteredMandats = computed(() => {
    let result = [...this.allMandats()];
    const tab = this.selectedTab();

    if (tab === 'ACTIVE') {
      result = result.filter(m => m.status === 'ACTIVE' || m.estActif);
    } else if (tab === 'DRAFT_UPCOMING') {
      result = result.filter(m => m.status === 'DRAFT' || m.status === 'UPCOMING');
    } else if (tab === 'ARCHIVED') {
      result = result.filter(
        m => m.status === 'CLOSED_ARCHIVED' || (!m.estActif && m.status !== 'DRAFT' && m.status !== 'UPCOMING')
      );
    }

    const term = this.searchTerm().toLowerCase().trim();
    if (term) {
      result = result.filter(m => {
        const nomMatches = m.nom ? m.nom.toLowerCase().includes(term) : false;
        const phaseMatches = m.phases ? m.phases.some(p => p.nom && p.nom.toLowerCase().includes(term)) : false;
        return nomMatches || phaseMatches;
      });
    }

    const col = this.sortColumn();
    const dir = this.sortDirection();
    if (col && dir) {
      const factor = dir === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        if (col === 'nom') {
          return (a.nom || '').localeCompare(b.nom || '', 'fr') * factor;
        }
        if (col === 'periode' || col === 'dateDebut') {
          const da = this.dateArrayToString(a.dateDebut);
          const db = this.dateArrayToString(b.dateDebut);
          return da.localeCompare(db) * factor;
        }
        return 0;
      });
    }

    return result;
  });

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
        catchError(err => {
          console.error('Error fetching periode mandats:', err);
          this.toast.error('Erreur lors de la récupération des périodes de mandat.');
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

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  onSortChange(columnKey: string): void {
    if (this.sortColumn() === columnKey) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(columnKey);
      this.sortDirection.set('asc');
    }
  }

  getTabCount(tab: MandatFilterTab): number {
    const mandats = this.allMandats();
    switch (tab) {
      case 'ALL':
        return mandats.length;
      case 'ACTIVE':
        return mandats.filter(m => m.status === 'ACTIVE' || m.estActif).length;
      case 'DRAFT_UPCOMING':
        return mandats.filter(m => m.status === 'DRAFT' || m.status === 'UPCOMING').length;
      case 'ARCHIVED':
        return mandats.filter(
          m => m.status === 'CLOSED_ARCHIVED' || (!m.estActif && m.status !== 'DRAFT' && m.status !== 'UPCOMING')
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
      error: err => {
        this.isActivatingId.set(null);
        this.toast.error("Impossible d'activer ce mandat.");
        console.error('Failed to activate mandat', err);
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
      error: err => {
        this.isDeleting.set(false);
        this.toast.error('Erreur lors de la suppression du mandat.');
        console.error('Failed to delete mandat', err);
        this.closeDeleteModal();
      },
    });
  }

  dateArrayToString(dateArray: [number, number, number] | number[] | null | undefined): string {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3) return '';
    const [year, month, day] = dateArray;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}
