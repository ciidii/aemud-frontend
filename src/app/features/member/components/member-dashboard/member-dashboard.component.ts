import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideAward,
  LucideCalendarRange,
  LucideGraduationCap,
  LucideRefreshCw,
  LucideShieldCheck,
  LucideSlidersHorizontal,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import { catchError, forkJoin, of } from 'rxjs';
import { MemberDataResponse } from '../../../../core/models/member-data.model';
import { SearchParams } from '../../../../core/models/SearchParams';
import { AppStateService } from '../../../../core/services/app-state.service';
import { FormReferentialsService } from '../../../../core/services/form-referentials.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCardComponent,
  UiDataTableComponent,
  UiKpiCardComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import { PeriodeMandatDto } from '../../../configuration/periode-mandat/models/periode-mandat.model';
import { MemberHttpService } from '../../services/member.http.service';

@Component({
  selector: 'app-member-dashboard',
  imports: [
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiKpiCardComponent,
    UiCardComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideUsers,
    LucideUserPlus,
    LucideGraduationCap,
    LucideAward,
    LucideShieldCheck,
    LucideCalendarRange,
    LucideSlidersHorizontal,
    LucideRefreshCw,
    LucideArrowRight,
  ],
  templateUrl: './member-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './member-dashboard.component.css',
})
export class MemberDashboardComponent implements OnInit {
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly totalMembers = signal(0);
  readonly activeStudents = signal(0);
  readonly alumniCount = signal(0);
  readonly structuresCount = signal(0);
  readonly recentMembers = signal<MemberDataResponse[]>([]);
  readonly activeMandat = signal<PeriodeMandatDto | null>(null);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'member', label: 'Membre' },
    { key: 'status', label: 'Statut' },
    { key: 'academic', label: 'Cursus / Profil' },
  ];

  private readonly memberHttpService = inject(MemberHttpService);
  private readonly formReferentialsService = inject(FormReferentialsService);
  private readonly appStateService = inject(AppStateService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.appStateService.activeMandat$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(m => this.activeMandat.set(m));
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const baseSearch = (overrides: Partial<SearchParams>): SearchParams => ({
      page: 1,
      rpp: 1,
      keyword: null,
      status: null,
      club: [],
      commission: [],
      paymentStatus: '',
      bourse: [],
      registrationStatus: null,
      mandatIds: [],
      phaseIds: [],
      registrationType: null,
      sortColumn: 'personalInfo.name',
      sortDirection: true,
      ...overrides,
    });

    forkJoin({
      all: this.memberHttpService.searchMember(baseSearch({ page: 1, rpp: 6 })),
      active: this.memberHttpService.searchMember(baseSearch({ status: 'ACTIVE' })),
      alumni: this.memberHttpService.searchMember(baseSearch({ status: 'ALUMNI' })),
      referentials: this.formReferentialsService.getFormReferentials().pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ all, active, alumni, referentials }) => {
        this.totalMembers.set(all.records || 0);
        this.recentMembers.set(all.items || []);
        this.activeStudents.set(active.records || 0);
        this.alumniCount.set(alumni.records || 0);
        if (referentials) {
          this.structuresCount.set((referentials.clubs?.length || 0) + (referentials.commissions?.length || 0));
        }
        this.isLoading.set(false);
      },
      error: err => {
        console.error('Failed to load member dashboard', err);
        this.errorMessage.set('Impossible de charger les indicateurs des membres.');
        this.toast.error('Erreur lors du chargement du tableau de bord.');
        this.isLoading.set(false);
      },
    });
  }

  openMember(member: MemberDataResponse): void {
    this.router.navigate(['/members/details', member.id]);
  }

  getFullName(member: MemberDataResponse): string {
    return `${member.personalInfo?.firstname || ''} ${member.personalInfo?.name || ''}`.trim() || 'Membre';
  }

  getStatusBadge(member: MemberDataResponse): { label: string; variant: UiBadgeVariant } {
    switch (member.status) {
      case 'ALUMNI':
        return { label: 'Alumni', variant: 'gold' };
      case 'INACTIVE':
        return { label: 'Inactif', variant: 'neutral' };
      case 'SUSPENDED':
        return { label: 'Suspendu', variant: 'danger' };
      default:
        return { label: 'Actif', variant: 'success' };
    }
  }
}
