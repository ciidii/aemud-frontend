import { AsyncPipe, UpperCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideAward,
  LucideBuilding,
  LucideDownload,
  LucideEllipsisVertical,
  LucideEye,
  LucideGitBranch,
  LucideMail,
  LucideMessageCircle,
  LucidePencil,
  LucidePhone,
  LucideShieldCheck,
  LucideTrash,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import { combineLatest, firstValueFrom, forkJoin, map, Observable, Subject, take, takeUntil } from 'rxjs';
import { MemberDataResponse } from '../../../../core/models/member-data.model';
import { SearchParams } from '../../../../core/models/SearchParams';
import { AppStateService } from '../../../../core/services/app-state.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  ConfirmDeleteModalComponent,
} from '../../../../shared/components/confirm-delete-modal/confirm-delete-modal.component';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiDataTableComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import { MemberHttpService } from '../../services/member.http.service';
import { MemberStateService, PaginationInfo, SortDirection } from '../../services/member.state.service';
import { ExportModalComponent } from './export-modal/export-modal.component';
import { FilterPanelComponent } from './filter-panel/filter-panel.component';
import { SendMessageModalComponent } from './send-message-modal/send-message-modal.component';
import { TableFiltersComponent } from './table-filters/table-filters.component';

@Component({
  selector: 'app-member-list',
  imports: [
    RouterLink,
    AsyncPipe,
    UpperCasePipe,
    ExportModalComponent,
    SendMessageModalComponent,
    FilterPanelComponent,
    TableFiltersComponent,
    ConfirmDeleteModalComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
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
    LucideMail,
    LucidePhone,
    LucideBuilding,
    LucideAward,
    LucideShieldCheck,
    LucideGitBranch,
    LucideEllipsisVertical,
    LucideEye,
    LucidePencil,
    LucideTrash,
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

  readonly isExportModalOpen = signal(false);
  readonly isSendMessageModalOpen = signal(false);
  readonly isFilterPanelOpen = signal(false);
  readonly isDeleteModalOpen = signal(false);
  readonly memberToDelete = signal<MemberDataResponse | null>(null);
  readonly recipientNumbers = signal<string[]>([]);
  readonly isSmsSelectMode = signal(false);
  readonly activeDropdownMemberId = signal<string | null>(null);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord', link: '/members/list-contribution' },
    { label: 'Gestion' },
    { label: 'Membres' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'member', label: 'Membre', sortable: true },
    { key: 'contact', label: 'Contact' },
    { key: 'status', label: 'Statut' },
    { key: 'cursus', label: 'Cursus / Métier' },
    { key: 'engagement', label: 'Engagement' },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  private memberStateService = inject(MemberStateService);
  private memberHttpService = inject(MemberHttpService);
  private appStateService = inject(AppStateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  private destroy$ = new Subject<void>();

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
    this.route.queryParamMap.pipe(take(1)).subscribe(params => {
      const smsMode = params.get('smsSelect') === 'true';
      this.isSmsSelectMode.set(smsMode);
      if (smsMode) {
        this.memberStateService.clearSelection();
      }

      const status = params.get('status');
      const keyword = params.get('keyword');
      const paymentStatus = params.get('paymentStatus');
      const pageStr = params.get('page');
      const page = pageStr ? parseInt(pageStr, 10) : 1;

      if (status || keyword || paymentStatus || pageStr) {
        this.memberStateService.updateSearchParams({
          status: status || null,
          keyword: keyword || null,
          paymentStatus: paymentStatus || '',
          page: !isNaN(page) && page > 0 ? page : 1,
        });
      }
    });

    this.memberStateService.searchMemberParamsObject$
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const queryParams: Record<string, string | number> = {};
        if (params.keyword) queryParams['keyword'] = params.keyword;
        if (params.status) queryParams['status'] = params.status;
        if (params.paymentStatus) queryParams['paymentStatus'] = params.paymentStatus;
        if (params.page && params.page > 1) queryParams['page'] = params.page;
        if (this.isSmsSelectMode()) queryParams['smsSelect'] = 'true';

        this.router.navigate([], {
          relativeTo: this.route,
          queryParams,
          replaceUrl: true,
        });
      });

    this.appStateService.loadInitialMandat().subscribe();
    this.memberStateService.fetchMembers().subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeDropdownMemberId.set(null);
  }

  toggleDropdown(memberId: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.update(current => (current === memberId ? null : memberId));
  }

  navigateToMember(member: MemberDataResponse): void {
    this.router.navigate(['/members/details', member.id]);
  }

  onAddMember(): void {
    this.router.navigateByUrl('/members/register-form');
  }

  onEditMember(memberId: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.set(null);
    this.router.navigate(['/members/details', memberId]);
  }

  onSendSmsToMember(member: MemberDataResponse, event: Event): void {
    event.stopPropagation();
    this.activeDropdownMemberId.set(null);
    if (member.contactInfo?.numberPhone) {
      const cleanPhone = this.normalizePhoneNumber(member.contactInfo.numberPhone);
      this.router.navigate(['/notifications/sms'], {
        state: { recipients: [cleanPhone] },
      });
    }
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

  toggleSendMessageModal(): void {
    if (this.isSmsSelectMode()) {
      this.useSelectionForSms();
      return;
    }

    if (this.isSendMessageModalOpen()) {
      this.isSendMessageModalOpen.set(false);
      return;
    }

    this.buildRecipientNumbers().then(numbers => {
      this.recipientNumbers.set(numbers);
      this.isSendMessageModalOpen.set(true);
    });
  }

  private async buildRecipientNumbers(): Promise<string[]> {
    return new Promise(resolve => {
      combineLatest([this.members$, this.memberStateService.selectedMemberIds$])
        .pipe(take(1))
        .subscribe(([members, selectedIds]) => {
          const safeMembers = members ?? [];
          const numbers = safeMembers
            .filter(member => selectedIds.includes(member.id) && !!member.contactInfo?.numberPhone)
            .map(member => this.normalizePhoneNumber(member.contactInfo.numberPhone))
            .filter((value, index, self) => self.indexOf(value) === index);
          resolve(numbers);
        });
    });
  }

  useSelectionForSms(): void {
    this.buildRecipientNumbers().then(numbers => {
      this.router.navigate(['/notifications/sms'], {
        state: { recipients: numbers },
      });
    });
  }

  private normalizePhoneNumber(raw: string): string {
    if (!raw) return '';
    return raw.replace(/\s+/g, '').replace(/\+/g, '');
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

  resetFilters(): void {
    this.memberStateService.updateSearchParams({
      page: 1,
      keyword: null,
      status: null,
      paymentStatus: '',
      registrationStatus: '',
      club: [],
      commission: [],
      bourse: [],
      mandatIds: [],
      phaseIds: [],
    });
    this.memberStateService.fetchMembers().subscribe();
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

  getWhatsAppUrl(phone?: string): string {
    if (!phone) return '#';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 9 && !clean.startsWith('221')) {
      clean = '221' + clean;
    }
    return `https://wa.me/${clean}`;
  }
}
