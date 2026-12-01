import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {Router} from '@angular/router';
import {
  LucideArrowRight,
  LucideArrowUpDown,
  LucideGitBranch,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import {Commission, CommissionAccessMode} from '../../../../core/models/member-data.model';
import {AemudSection} from '../../../../core/models/user.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {UiBadgeComponent} from '../../../../shared/ui/badge/ui-badge.component';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiCardComponent} from '../../../../shared/ui/card/ui-card.component';
import {UiDialogShellComponent} from '../../../../shared/ui/dialog/ui-dialog-shell.component';
import {UiControlDirective} from '../../../../shared/ui/form-field/ui-control.directive';
import {UiToolbarComponent} from '../../../../shared/ui/page-shell/ui-toolbar.component';
import {UiSkeletonComponent} from '../../../../shared/ui/skeleton/ui-skeleton.component';
import {UiEmptyStateComponent} from '../../../../shared/ui/states/ui-empty-state.component';
import {UiErrorStateComponent} from '../../../../shared/ui/states/ui-error-state.component';
import {CommissionService} from '../../services/commission.service';
import {CommissionFormComponent} from '../commission-form/commission-form.component';

type AccessModeFilter = 'ALL' | CommissionAccessMode;

@Component({
  selector: 'app-commission-admin',
  imports: [
    CommissionFormComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiCardComponent,
    UiControlDirective,
    UiDialogShellComponent,
    UiToolbarComponent,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    LucideArrowRight,
    LucideArrowUpDown,
    LucideGitBranch,
    LucidePencil,
    LucidePlus,
    LucideRotateCcw,
    LucideSearch,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './commission-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./commission-admin.component.css'],
})
export class CommissionAdminComponent implements OnInit {
  private readonly commissionService = inject(CommissionService);
  private readonly sessionService = inject(SessionService);
  private readonly appStateService = inject(AppStateService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly commissions = signal<Commission[]>([]);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly accessModeFilter = signal<AccessModeFilter>('ALL');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly selectedCommission = signal<Commission | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly modalServerError = signal<{ field?: string; message: string } | null>(null);

  readonly isGlobalScope = this.sessionService.isGlobalScope();
  readonly canManageCommissions = this.sessionService.canManageCommissions();
  readonly canReadMembers = this.sessionService.hasPermission('MEMBER_READ');

  readonly activeSectionScope = computed<AemudSection | null>(() =>
    this.isGlobalScope
      ? this.appStateService.restrictedSection()
      : this.sessionService.getRestrictedSection()
  );

  readonly commissionsInScope = computed(() => {
    const scope = this.activeSectionScope();
    if (!scope) {
      return this.commissions();
    }
    return this.commissions().filter(
      (commission) => (commission.section ?? 'MASCULINE') === scope
    );
  });

  readonly commissionsCount = computed(() => this.commissionsInScope().length);

  readonly filteredCommissions = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const modeFilter = this.accessModeFilter();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return this.commissionsInScope()
      .filter((commission) => {
        if (query && !commission.name.toLowerCase().includes(query)) {
          return false;
        }
        const effectiveMode = commission.accessMode ?? 'OPEN';
        if (modeFilter !== 'ALL' && effectiveMode !== modeFilter) {
          return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }) * dir);
  });

  readonly hasLocalFilters = computed(
    () => Boolean(this.searchTerm().trim()) || this.accessModeFilter() !== 'ALL'
  );

  readonly accessModeOptions: { value: AccessModeFilter; label: string }[] = [
    { value: 'ALL', label: 'Toutes' },
    { value: 'OPEN', label: 'Ouvertes' },
    { value: 'COOPTATION', label: 'Sur cooptation' },
  ];

  readonly skeletonPlaceholders = [1, 2, 3, 4, 5, 6];

  ngOnInit(): void {
    this.loadCommissions();
  }

  loadCommissions(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.commissionService.getAllCommissions().subscribe({
      next: (data) => {
        this.commissions.set(data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const parsed = this.toastService.fromApiError(
          err,
          'Impossible de charger la liste des commissions.'
        );
        this.errorMessage.set(parsed.message);
        this.loading.set(false);
      },
    });
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  setAccessModeFilter(mode: AccessModeFilter): void {
    this.accessModeFilter.set(mode);
  }

  resetLocalFilters(): void {
    this.searchTerm.set('');
    this.accessModeFilter.set('ALL');
  }

  toggleSortDirection(): void {
    this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
  }

  openCommissionMembers(commission: Commission): void {
    if (!commission.id || !this.canReadMembers) return;
    this.router.navigate(['/members/list-members'], {
      queryParams: { commission: commission.id },
    });
  }

  openCommissionModal(commission: Commission | null = null): void {
    this.selectedCommission.set(commission);
    this.modalServerError.set(null);
    this.isModalOpen.set(true);
  }

  closeCommissionModal(): void {
    if (this.isSaving()) return;
    this.isModalOpen.set(false);
    this.selectedCommission.set(null);
    this.modalServerError.set(null);
  }

  onSaveCommission(commissionData: Commission): void {
    this.isSaving.set(true);
    this.modalServerError.set(null);

    const isUpdate = Boolean(commissionData.id);
    const request$ = isUpdate
      ? this.commissionService.updateCommission(commissionData)
      : this.commissionService.createCommission({
          name: commissionData.name,
          section: commissionData.section,
          accessMode: commissionData.accessMode,
        });

    request$.subscribe({
      next: () => {
        this.toastService.success(
          isUpdate ? 'Commission modifiée avec succès.' : 'Commission créée avec succès.'
        );
        this.isSaving.set(false);
        this.closeCommissionModal();
        this.loadCommissions();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          "Erreur lors de l'enregistrement de la commission."
        );
        this.modalServerError.set({
          field: parsed.fieldErrors[0]?.field ?? 'name',
          message: parsed.message,
        });
      },
    });
  }

  openDeleteConfirm(commission: Commission): void {
    this.selectedCommission.set(commission);
    this.isConfirmOpen.set(true);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.isConfirmOpen.set(false);
    this.selectedCommission.set(null);
  }

  onDeleteCommission(): void {
    const commission = this.selectedCommission();
    if (!commission?.id) return;

    this.isDeleting.set(true);
    this.commissionService.deleteCommission(commission.id).subscribe({
      next: () => {
        this.toastService.success('Commission supprimée avec succès.');
        this.isDeleting.set(false);
        this.closeDeleteConfirm();
        this.loadCommissions();
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.toastService.fromApiError(err, 'Erreur lors de la suppression de la commission.');
      },
    });
  }
}
