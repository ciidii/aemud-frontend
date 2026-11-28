import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {LucideGitBranch, LucidePencil, LucidePlus, LucideTrash2} from '@lucide/angular';
import {Commission} from '../../../../core/models/member-data.model';
import {AemudSection} from '../../../../core/models/user.model';
import {ToastService} from '../../../../core/services/toast.service';
import {SessionService} from '../../../../core/services/session.service';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiDataTableComponent,
  UiDialogShellComponent,
  UiSectionComponent,
  UiSortDirection,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import {CommissionService} from '../../services/commission.service';
import {CommissionFormComponent} from '../commission-form/commission-form.component';

@Component({
  selector: 'app-commission-admin',
  imports: [
    CommissionFormComponent,
    UiSectionComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiDialogShellComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideGitBranch,
    LucidePlus,
    LucidePencil,
    LucideTrash2,
  ],
  templateUrl: './commission-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./commission-admin.component.css'],
})
export class CommissionAdminComponent implements OnInit {
  private readonly commissionService = inject(CommissionService);
  private readonly toastService = inject(ToastService);
  private readonly sessionService = inject(SessionService);

  readonly canManageCommissions = this.sessionService.canManageCommissions();
  readonly commissions = signal<Commission[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly sectionFilter = signal<AemudSection | 'ALL'>('ALL');
  readonly sortDirection = signal<UiSortDirection>('asc');
  readonly isGlobalScope = this.sessionService.isGlobalScope();

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly selectedCommission = signal<Commission | null>(null);
  readonly modalServerError = signal<{ field?: string; message: string } | null>(null);

  readonly columns: UiTableColumn[] = this.canManageCommissions
    ? [
        { key: 'name', label: 'Nom de la commission', sortable: true },
        { key: 'section', label: 'Section' },
        { key: 'accessMode', label: 'Recrutement' },
        { key: 'actions', label: 'Actions', align: 'right' },
      ]
    : [
        { key: 'name', label: 'Nom de la commission', sortable: true },
        { key: 'section', label: 'Section' },
        { key: 'accessMode', label: 'Recrutement' },
      ];

  readonly filteredCommissions = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const secFilter = this.sectionFilter();
    const dir = this.sortDirection();
    const base = this.commissions().filter(c => {
      const matchesTerm = !term || c.name.toLowerCase().includes(term);
      const matchesSection = secFilter === 'ALL' || (c.section ?? 'MASCULINE') === secFilter;
      return matchesTerm && matchesSection;
    });

    if (!dir) return base;
    return [...base].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  ngOnInit(): void {
    this.loadCommissions();
  }

  loadCommissions(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.commissionService.getAllCommissions().subscribe({
      next: list => {
        this.commissions.set(list ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de charger la liste des commissions.');
        this.loading.set(false);
      },
    });
  }

  toggleSort(colKey: string): void {
    if (colKey !== 'name') return;
    this.sortDirection.update(d => (d === 'asc' ? 'desc' : 'asc'));
  }

  openCommissionModal(commission: Commission | null = null): void {
    this.selectedCommission.set(commission);
    this.modalServerError.set(null);
    this.isModalOpen.set(true);
  }

  closeCommissionModal(): void {
    this.isModalOpen.set(false);
    this.selectedCommission.set(null);
    this.modalServerError.set(null);
  }

  onSaveCommission(commissionData: Commission): void {
    this.isSaving.set(true);
    this.modalServerError.set(null);
    const saveOperation = commissionData.id
      ? this.commissionService.updateCommission(commissionData)
      : this.commissionService.createCommission({
          name: commissionData.name,
          section: commissionData.section,
          accessMode: commissionData.accessMode,
        });

    saveOperation.subscribe({
      next: () => {
        this.toastService.success(
          `Commission ${commissionData.id ? 'modifiée' : 'créée'} avec succès.`
        );
        this.isSaving.set(false);
        this.closeCommissionModal();
        this.loadCommissions();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          'Erreur lors de la sauvegarde de la commission.'
        );
        this.modalServerError.set({
          field: parsed.fieldErrors[0]?.field || 'name',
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
