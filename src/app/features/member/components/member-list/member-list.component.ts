import {AsyncPipe, CurrencyPipe, UpperCasePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideAward,
  LucideBanknote,
  LucideBriefcase,
  LucideBuilding,
  LucideCheck,
  LucideClock,
  LucideDownload,
  LucideEllipsisVertical,
  LucideEye,
  LucideGitBranch,
  LucideMail,
  LucideMapPin,
  LucideMessageCircle,
  LucidePencil,
  LucidePhone,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideShieldCheck,
  LucideTrash,
  LucideUserCheck,
  LucideUserPlus,
  LucideUsers,
  LucideUserX,
  LucideX,
} from '@lucide/angular';
import {combineLatest, firstValueFrom, forkJoin, map, Observable, Subject, take, takeUntil} from 'rxjs';
import {MemberDataResponse} from '../../../../core/models/member-data.model';
import {RegistrationModel} from '../../../../core/models/RegistrationModel';
import {MemberSegment, SearchParams} from '../../../../core/models/SearchParams';
import {AemudSection} from '../../../../core/models/user.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiDataTableComponent,
  UiModalComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {MemberHttpService, MemberSegmentsSummary} from '../../services/member.http.service';
import {MemberStateService, PaginationInfo, SortDirection} from '../../services/member.state.service';
import {ExportModalComponent} from './export-modal/export-modal.component';
import {FilterPanelComponent} from './filter-panel/filter-panel.component';
import {MemberSpaceNavComponent} from '../member-space-nav/member-space-nav.component';

interface MemberFilterChip {
  key: string;
  label: string;
}

const TAB_PARAM_TO_SEGMENT: Record<string, MemberSegment> = {
  all: 'ALL',
  students: 'STUDENTS',
  'not-registered': 'NOT_REGISTERED',
  registered: 'REGISTERED',
  unpaid: 'UNPAID_REGISTRATIONS',
  alumni: 'ALUMNI',
  inactive: 'INACTIVE',
};

const SEGMENT_TO_TAB_PARAM: Record<MemberSegment, string> = {
  ALL: 'all',
  STUDENTS: 'students',
  NOT_REGISTERED: 'not-registered',
  REGISTERED: 'registered',
  UNPAID_REGISTRATIONS: 'unpaid',
  ALUMNI: 'alumni',
  INACTIVE: 'inactive',
};

const SUPPORT_TYPE_LABELS: Record<string, string> = {
  FINANCIAL_DONATION: 'Soutien financier',
  ACADEMIC_MENTORING: 'Mentorat',
  JOB_INTERNSHIP_SHARING: 'Emploi & Stages',
  CONFERENCE_SPEAKER: 'Conférences',
};

@Component({
  selector: 'app-member-list',
  imports: [
    AsyncPipe,
    CurrencyPipe,
    UpperCasePipe,
    ExportModalComponent,
    FilterPanelComponent,
    MemberSpaceNavComponent,
    UiModalComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideDownload,
    LucideUserPlus,
    LucideMessageCircle,
    LucideUsers,
    LucideUserCheck,
    LucideCheck,
    LucideClock,
    LucideRefreshCw,
    LucideBanknote,
    LucideBriefcase,
    LucideUserX,
    LucideMail,
    LucidePhone,
    LucideBuilding,
    LucideMapPin,
    LucideAward,
    LucideShieldCheck,
    LucideGitBranch,
    LucideEllipsisVertical,
    LucideEye,
    LucidePencil,
    LucideTrash,
    LucideX,
    LucideRotateCcw,
  ],
  templateUrl: './member-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './member-list.component.scss',
})
export class MemberListComponent implements OnInit, OnDestroy {
  members$: Observable<MemberDataResponse[]>;
  loading$: Observable<boolean>;
  totalItems$: Observable<number>;
  selectedMemberIds$: Observable<string[]>;
  selectedMembersCount$: Observable<number>;
  hasSelection$: Observable<boolean>;
  sortColumn$: Observable<string>;
  sortDirection$: Observable<SortDirection>;
  paginationInfo$: Observable<PaginationInfo>;
  searchParamsForExport$: Observable<Partial<SearchParams>>;

  readonly activeSegment = signal<MemberSegment>('ALL');
  readonly segmentsSummary = signal<MemberSegmentsSummary | null>(null);
  readonly searchKeyword = signal<string>('');
  readonly activeChips = signal<MemberFilterChip[]>([]);
  readonly activeFilterCount = computed(() => this.activeChips().length);
  readonly filtersActive = computed(() => this.activeChips().length > 0);
  readonly isExportModalOpen = signal(false);
  readonly isFilterPanelOpen = signal(false);
  readonly isDeleteModalOpen = signal(false);
  readonly memberToDelete = signal<MemberDataResponse | null>(null);
  readonly activeDropdownMemberId = signal<string | null>(null);
  readonly mobileActionsMember = signal<MemberDataResponse | null>(null);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Membres' },
    { label: 'Annuaire' },
  ];

  readonly columns = computed<UiTableColumn[]>(() => {
    switch (this.activeSegment()) {
      case 'STUDENTS':
      case 'NOT_REGISTERED':
      case 'REGISTERED':
        return [
          { key: 'member', label: 'Étudiant', sortable: true },
          { key: 'contact', label: 'Contact' },
          { key: 'cursus', label: 'Cursus & Établissement' },
          { key: 'registrationPayment', label: 'Inscription & Bourse' },
          { key: 'engagement', label: 'Clubs & Commissions' },
          { key: 'actions', label: 'Actions', align: 'right' },
        ];
      case 'UNPAID_REGISTRATIONS':
        return [
          { key: 'member', label: 'Étudiant', sortable: true },
          { key: 'contact', label: 'Contact' },
          { key: 'cursus', label: 'Cursus' },
          { key: 'unpaidFee', label: 'Frais à encaisser' },
          { key: 'actions', label: 'Actions', align: 'right' },
        ];
      case 'ALUMNI':
        return [
          { key: 'member', label: 'Diplômé / Alumni', sortable: true },
          { key: 'contact', label: 'Contact' },
          { key: 'profession', label: 'Profession & Localisation' },
          { key: 'support', label: 'Mécénat & Promotion' },
          { key: 'actions', label: 'Actions', align: 'right' },
        ];
      case 'INACTIVE':
        return [
          { key: 'member', label: 'Membre inactif', sortable: true },
          { key: 'contact', label: 'Contact' },
          { key: 'cursus', label: 'Dernier profil connu' },
          { key: 'engagement', label: 'Engagement' },
          { key: 'actions', label: 'Actions', align: 'right' },
        ];
      case 'ALL':
      default:
        return [
          { key: 'member', label: 'Membre', sortable: true },
          { key: 'contact', label: 'Contact' },
          { key: 'status', label: 'Statut' },
          { key: 'profile', label: 'Cursus / Métier' },
          { key: 'engagement', label: 'Engagement' },
          { key: 'actions', label: 'Actions', align: 'right' },
        ];
    }
  });

  private memberStateService = inject(MemberStateService);
  private memberHttpService = inject(MemberHttpService);
  private appStateService = inject(AppStateService);
  private sessionService = inject(SessionService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  private destroy$ = new Subject<void>();

  readonly isGlobalScope = this.sessionService.isGlobalScope();
  readonly sectionScopeLabel = this.sessionService.getSectionLabel();
  readonly canCreateMember = this.sessionService.canCreateMember();
  readonly canCreateRegistration = this.sessionService.hasPermission('REGISTRATION_CREATE');
  readonly canExportMembers = this.sessionService.canExportMembers();
  readonly activeSection = signal<AemudSection | null>(null);
  private initialized = false;

  constructor() {
    this.members$ = this.memberStateService.paginatedMembers$;
    this.loading$ = this.memberStateService.loading$;
    this.totalItems$ = this.memberStateService.totalItems$;
    this.selectedMemberIds$ = this.memberStateService.selectedMemberIds$;
    this.selectedMembersCount$ = this.memberStateService.selectedMembersCount$;
    this.hasSelection$ = this.memberStateService.hasSelection$;
    this.sortColumn$ = this.memberStateService.sortColumn$;
    this.sortDirection$ = this.memberStateService.sortDirection$;
    this.paginationInfo$ = this.memberStateService.paginationInfo$;

    effect(() => {
      const globalSection = this.appStateService.restrictedSection();
      if (!this.initialized || !this.isGlobalScope) {
        return;
      }
      if (globalSection !== this.activeSection()) {
        this.activeSection.set(globalSection);
        this.memberStateService.setSectionFilter(globalSection);
      }
    });

    this.searchParamsForExport$ = combineLatest([
      this.memberStateService.selectedMemberIds$,
      this.memberStateService.searchMemberParamsObject$,
    ]).pipe(
      map(([selectedIds, currentFilters]) => {
        if (selectedIds.length > 0) {
          return { memberIds: selectedIds };
        }
        return currentFilters;
      })
    );
  }

  ngOnInit(): void {
    this.initialized = true;
    const initialSection = this.isGlobalScope
      ? this.appStateService.restrictedSection()
      : this.sessionService.getRestrictedSection();
    this.activeSection.set(initialSection);

    this.totalItems$
      .pipe(takeUntil(this.destroy$))
      .subscribe(total => {
        this.appStateService.setHeaderPageContext({
          countLabel: `${total} membre${total > 1 ? 's' : ''}`,
        });
      });

    this.memberStateService.segmentsSummary$
      .pipe(takeUntil(this.destroy$))
      .subscribe(summary => this.segmentsSummary.set(summary));

    this.route.queryParamMap.pipe(take(1)).subscribe(params => {
      const tab = params.get('tab');
      const status = params.get('status');
      const keyword = params.get('keyword');
      const paymentStatus = params.get('paymentStatus');
      const mandatId = params.get('mandatId');
      const phaseId = params.get('phaseId');
      const club = params.get('club');
      const commission = params.get('commission');
      const pageStr = params.get('page');
      const page = pageStr ? parseInt(pageStr, 10) : 1;

      const resolvedSegment = this.resolveInitialSegment(tab, status, paymentStatus);
      this.activeSegment.set(resolvedSegment);

      const update: Partial<SearchParams> = {
        segment: resolvedSegment,
        section: initialSection,
        status: resolvedSegment === 'ALL' && status ? status : null,
        keyword: keyword || null,
        paymentStatus: resolvedSegment === 'UNPAID_REGISTRATIONS' ? '' : paymentStatus || '',
        mandatIds: mandatId ? [mandatId] : [],
        phaseIds: phaseId ? [phaseId] : [],
        club: club ? [club] : [],
        commission: commission ? [commission] : [],
        page: !isNaN(page) && page > 0 ? page : 1,
      };
      this.memberStateService.updateSearchParams(update);
    });

    this.memberStateService.searchMemberParamsObject$
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const segment = params.segment ?? 'ALL';
        this.activeSegment.set(segment);
        this.activeSection.set(params.section ?? null);
        this.searchKeyword.set(params.keyword ?? '');
        this.activeChips.set(this.buildActiveFilterChips(params));

        const queryParams: Record<string, string | number> = {};
        if (segment !== 'ALL') {
          queryParams['tab'] = SEGMENT_TO_TAB_PARAM[segment];
        }
        if (params.keyword) queryParams['keyword'] = params.keyword;
        if (segment === 'ALL' && params.status) queryParams['status'] = params.status;
        if (params.paymentStatus) queryParams['paymentStatus'] = params.paymentStatus;
        if (params.mandatIds && params.mandatIds.length === 1) queryParams['mandatId'] = params.mandatIds[0];
        if (params.phaseIds && params.phaseIds.length === 1) queryParams['phaseId'] = params.phaseIds[0];
        if (params.club && params.club.length === 1) queryParams['club'] = params.club[0];
        if (params.commission && params.commission.length === 1) queryParams['commission'] = params.commission[0];
        if (params.page && params.page > 1) queryParams['page'] = params.page;

        this.router.navigate([], {
          relativeTo: this.route,
          queryParams,
          replaceUrl: true,
        });
      });

    this.appStateService.loadInitialMandat().subscribe();
    this.memberStateService.fetchSegmentsSummary().subscribe();
    this.memberStateService.fetchMembers().subscribe();
  }

  private resolveInitialSegment(
    tab: string | null,
    status: string | null,
    paymentStatus: string | null
  ): MemberSegment {
    if (tab && TAB_PARAM_TO_SEGMENT[tab.toLowerCase()]) {
      return TAB_PARAM_TO_SEGMENT[tab.toLowerCase()];
    }
    if (paymentStatus === 'PENDING') {
      return 'UNPAID_REGISTRATIONS';
    }
    if (status === 'ACTIVE') return 'STUDENTS';
    if (status === 'ALUMNI') return 'ALUMNI';
    if (status === 'INACTIVE') return 'INACTIVE';
    return 'ALL';
  }

  ngOnDestroy(): void {
    this.appStateService.clearHeaderPageContext();
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSegmentChange(tabId: string): void {
    const nextSegment = (tabId as MemberSegment) || 'ALL';
    if (nextSegment === this.activeSegment()) {
      return;
    }
    this.activeSegment.set(nextSegment);
    this.memberStateService.setSegment(nextSegment);
  }

  onSectionFilterChange(section: AemudSection | null): void {
    if (!this.isGlobalScope || section === this.activeSection()) {
      return;
    }
    this.activeSection.set(section);
    this.appStateService.setSelectedSection(section ?? 'GLOBAL');
    this.memberStateService.setSectionFilter(section);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeDropdownMemberId.set(null);
  }

  toggleDropdown(memberId: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.update(current => (current === memberId ? null : memberId));
  }

  openMobileActions(member: MemberDataResponse, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.set(null);
    this.mobileActionsMember.set(member);
  }

  closeMobileActions(): void {
    this.mobileActionsMember.set(null);
  }

  navigateToMember(member: MemberDataResponse): void {
    this.activeDropdownMemberId.set(null);
    this.mobileActionsMember.set(null);
    this.router.navigate(['/members/details', member.id]);
  }

  onAddMember(): void {
    this.router.navigateByUrl('/members/register-form');
  }

  onOpenReregister(memberId?: string, event?: Event): void {
    event?.stopPropagation();
    this.activeDropdownMemberId.set(null);
    this.mobileActionsMember.set(null);
    if (memberId) {
      this.router.navigate(['/members/reregister', memberId]);
    } else {
      this.router.navigateByUrl('/members/reregister');
    }
  }

  onEditMember(memberId: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.set(null);
    this.mobileActionsMember.set(null);
    this.router.navigate(['/members/details', memberId]);
  }

  onSort(columnKey: string): void {
    const sortField = columnKey === 'member' ? 'personalInfo.firstname' : columnKey;
    this.memberStateService.updateSort(sortField);
  }

  onToggleSelectAll(): void {
    this.members$.pipe(take(1)).subscribe(list => {
      if (!list || list.length === 0) return;
      this.selectedMemberIds$.pipe(take(1)).subscribe(selectedIds => {
        const allIds = list.map(m => m.id);
        const allSelected = allIds.every(id => selectedIds.includes(id));
        this.memberStateService.toggleSelectAll(allIds, allSelected);
      });
    });
  }

  onToggleRowSelect(memberId: string): void {
    this.memberStateService.toggleMemberSelection(memberId);
  }

  onClearSelection(): void {
    this.memberStateService.clearSelection();
  }

  onPageChange(page: number): void {
    this.memberStateService.goToPage(page);
  }

  onPageSizeChange(size: number): void {
    this.memberStateService.setPageSize(size);
  }

  toggleExportModal(): void {
    this.isExportModalOpen.update(v => !v);
  }

  toggleFilterPanel(): void {
    this.isFilterPanelOpen.update(v => !v);
  }

  toggleDeleteModal(): void {
    this.memberToDelete.set(null);
    this.isDeleteModalOpen.update(v => !v);
  }

  handleSingleDelete(member: MemberDataResponse, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.set(null);
    this.mobileActionsMember.set(null);
    this.memberToDelete.set(member);
    this.isDeleteModalOpen.set(true);
  }

  async onDeleteConfirmed(): Promise<void> {
    const targetMember = this.memberToDelete();
    if (targetMember) {
      this.memberHttpService.deleteMember(targetMember.id).subscribe({
        next: () => {
          this.toast.success('Membre supprimé avec succès.');
          this.memberToDelete.set(null);
          this.isDeleteModalOpen.set(false);
          this.memberStateService.fetchSegmentsSummary().subscribe();
          this.memberStateService.fetchMembers().subscribe();
        },
        error: () => {
          this.toast.error('Impossible de supprimer ce membre.');
          this.memberToDelete.set(null);
          this.isDeleteModalOpen.set(false);
        },
      });
    } else {
      const selectedIds = await firstValueFrom(this.memberStateService.selectedMemberIds$);
      if (selectedIds && selectedIds.length > 0) {
        const deleteObservables = selectedIds.map(id => this.memberHttpService.deleteMember(id));
        forkJoin(deleteObservables).subscribe({
          next: () => {
            this.toast.success(`${selectedIds.length} membre(s) supprimé(s) avec succès.`);
            this.memberStateService.clearSelection();
            this.isDeleteModalOpen.set(false);
            this.memberStateService.fetchSegmentsSummary().subscribe();
            this.memberStateService.fetchMembers().subscribe();
          },
          error: () => {
            this.toast.error('Une erreur est survenue lors de la suppression groupée.');
            this.isDeleteModalOpen.set(false);
            this.memberStateService.fetchMembers().subscribe();
          },
        });
      } else {
        this.toggleDeleteModal();
      }
    }
  }

  applyFilters(filters: Partial<SearchParams>): void {
    this.memberStateService.updateSearchParams({ ...filters, page: 1 });
    this.memberStateService.fetchMembers().subscribe();
  }

  onSearchChange(term: string): void {
    const keyword = term.trim() || null;
    this.memberStateService.updateSearchParams({ keyword, page: 1 });
    this.memberStateService.fetchMembers().subscribe();
  }

  removeChip(chip: MemberFilterChip): void {
    if (chip.key === 'section') {
      this.onSectionFilterChange(null);
      return;
    }
    const resetPatches: Record<string, Partial<SearchParams>> = {
      keyword: { keyword: null },
      status: { status: null },
      paymentStatus: { paymentStatus: '' },
      registrationStatus: { registrationStatus: null },
      club: { club: [] },
      commission: { commission: [] },
      bourse: { bourse: [] },
      mandatIds: { mandatIds: [] },
      phaseIds: { phaseIds: [] },
    };
    const patch = resetPatches[chip.key];
    if (!patch) {
      return;
    }
    this.memberStateService.updateSearchParams({ page: 1, ...patch });
    this.memberStateService.fetchMembers().subscribe();
  }

  resetFilters(): void {
    this.activeSection.set(null);
    this.memberStateService.updateSearchParams({
      page: 1,
      keyword: null,
      section: null,
      status: null,
      paymentStatus: '',
      registrationStatus: null,
      club: [],
      commission: [],
      bourse: [],
      mandatIds: [],
      phaseIds: [],
    });
    this.memberStateService.fetchSegmentsSummary().subscribe();
    this.memberStateService.fetchMembers().subscribe();
  }

  private buildActiveFilterChips(params: Partial<SearchParams>): MemberFilterChip[] {
    const chips: MemberFilterChip[] = [];

    if (params.section) {
      chips.push({
        key: 'section',
        label: params.section === 'FEMININE' ? 'Section : Féminine' : 'Section : Masculine',
      });
    }

    if (params.keyword?.trim()) {
      chips.push({ key: 'keyword', label: `Recherche : "${params.keyword}"` });
    }

    if (params.status && (!params.segment || params.segment === 'ALL')) {
      const statusLabels: Record<string, string> = {
        ACTIVE: 'Étudiants Actifs',
        ALUMNI: 'Alumni / Diplômés',
        INACTIVE: 'Inactifs',
      };
      chips.push({
        key: 'status',
        label: `Statut : ${statusLabels[params.status] ?? params.status}`,
      });
    }

    if (params.paymentStatus) {
      chips.push({
        key: 'paymentStatus',
        label: params.paymentStatus === 'PAID' ? "Frais d'adhésion réglés" : 'Frais en attente',
      });
    }

    if (params.registrationStatus) {
      const regLabels: Record<string, string> = {
        COMPLETED: 'Dossier : Complété',
        UNCOMPLETED: 'Dossier : Incomplet',
        EXPIRED: 'Dossier : Expiré',
      };
      chips.push({
        key: 'registrationStatus',
        label: regLabels[params.registrationStatus] ?? `Inscription : ${params.registrationStatus}`,
      });
    }

    const arrayChips: { key: string; label: string; values?: unknown[] | null }[] = [
      { key: 'club', label: 'Clubs', values: params.club },
      { key: 'commission', label: 'Commissions', values: params.commission },
      { key: 'bourse', label: 'Bourses', values: params.bourse },
      { key: 'mandatIds', label: 'Mandats', values: params.mandatIds },
      { key: 'phaseIds', label: 'Phases', values: params.phaseIds },
    ];
    for (const entry of arrayChips) {
      if (entry.values && entry.values.length > 0) {
        chips.push({ key: entry.key, label: `${entry.label} (${entry.values.length})` });
      }
    }

    return chips;
  }

  getFullName(member: MemberDataResponse): string {
    const first = member.personalInfo?.firstname ?? '';
    const last = member.personalInfo?.name ?? '';
    return `${first} ${last}`.trim() || 'Membre';
  }

  getStatusBadge(member: MemberDataResponse): { label: string; variant: UiBadgeVariant } {
    if (member.status === 'ALUMNI') {
      return { label: 'Alumni / Diplômé', variant: 'info' };
    }
    if (member.status === 'INACTIVE') {
      return { label: 'Inactif', variant: 'neutral' };
    }
    return { label: 'Étudiant Actif', variant: 'success' };
  }

  getLatestRegistration(member: MemberDataResponse): RegistrationModel | null {
    const regs = member.registrations;
    if (!regs || regs.length === 0) {
      return null;
    }
    const active = regs.filter(r => r.registrationStatus !== 'CANCELLED');
    const pool = active.length > 0 ? active : regs;
    return pool[pool.length - 1];
  }

  getUnpaidRegistration(member: MemberDataResponse): RegistrationModel | null {
    const regs = member.registrations;
    if (!regs || regs.length === 0) {
      return null;
    }
    const unpaid = regs.filter(r => !r.statusPayment && r.registrationStatus !== 'CANCELLED');
    return unpaid.length > 0 ? unpaid[unpaid.length - 1] : null;
  }

  formatSupportType(raw: string): string {
    return SUPPORT_TYPE_LABELS[raw] ?? raw;
  }

  getWhatsAppUrl(phone?: string): string {
    if (!phone) return '#';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 9 && !clean.startsWith('221')) {
      clean = '221' + clean;
    }
    return `https://wa.me/${clean}`;
  }
}
