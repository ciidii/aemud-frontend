import {CurrencyPipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {LucideAward, LucidePencil, LucidePlus, LucideTrash2} from '@lucide/angular';
import {BourseModel} from '../../../../core/models/bourse.model';
import {ToastService} from '../../../../core/services/toast.service';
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
import {BourseService} from '../../services/bourse.service';
import {BourseFormComponent} from '../bourse-form/bourse-form.component';

@Component({
  selector: 'app-bourse-admin',
  imports: [
    CurrencyPipe,
    BourseFormComponent,
    UiSectionComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiDialogShellComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideAward,
    LucidePlus,
    LucidePencil,
    LucideTrash2,
  ],
  templateUrl: './bourse-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./bourse-admin.component.css'],
})
export class BourseAdminComponent implements OnInit {
  private readonly bourseService = inject(BourseService);
  private readonly toastService = inject(ToastService);

  readonly bourses = signal<BourseModel[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly sortColumn = signal<'libelle' | 'montant'>('libelle');
  readonly sortDirection = signal<UiSortDirection>('asc');

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly selectedBourse = signal<BourseModel | null>(null);
  readonly modalServerError = signal<{ field?: string; message: string } | null>(null);

  readonly columns: UiTableColumn[] = [
    { key: 'libelle', label: 'Type de bourse', sortable: true },
    { key: 'montant', label: 'Montant', sortable: true },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  readonly filteredBourses = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const col = this.sortColumn();
    const dir = this.sortDirection();

    const base = term
      ? this.bourses().filter(b => b.libelle.toLowerCase().includes(term))
      : [...this.bourses()];

    if (!dir) return base;
    return [...base].sort((a, b) => {
      const cmp =
        col === 'montant'
          ? (a.montant ?? 0) - (b.montant ?? 0)
          : a.libelle.localeCompare(b.libelle, 'fr', { sensitivity: 'base' });
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  ngOnInit(): void {
    this.loadBourses();
  }

  loadBourses(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.bourseService.getAllBourses().subscribe({
      next: list => {
        this.bourses.set(list ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de charger la liste des bourses.');
        this.loading.set(false);
      },
    });
  }

  toggleSort(colKey: string): void {
    if (colKey !== 'libelle' && colKey !== 'montant') return;
    if (this.sortColumn() === colKey) {
      this.sortDirection.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortColumn.set(colKey);
      this.sortDirection.set('asc');
    }
  }

  openBourseModal(bourse: BourseModel | null = null): void {
    this.selectedBourse.set(bourse);
    this.modalServerError.set(null);
    this.isModalOpen.set(true);
  }

  closeBourseModal(): void {
    this.isModalOpen.set(false);
    this.selectedBourse.set(null);
    this.modalServerError.set(null);
  }

  onSaveBourse(bourseData: BourseModel): void {
    this.isSaving.set(true);
    this.modalServerError.set(null);
    const saveOperation = bourseData.id
      ? this.bourseService.updateBourse(bourseData)
      : this.bourseService.createBourse({ libelle: bourseData.libelle, montant: bourseData.montant, id: 0 });

    saveOperation.subscribe({
      next: () => {
        this.toastService.success(`Bourse ${bourseData.id ? 'modifiée' : 'créée'} avec succès.`);
        this.isSaving.set(false);
        this.closeBourseModal();
        this.loadBourses();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        const parsed = this.toastService.fromApiError(err, 'Erreur lors de la sauvegarde de la bourse.');
        this.modalServerError.set({
          field: parsed.fieldErrors[0]?.field || 'libelle',
          message: parsed.message,
        });
      },
    });
  }

  openDeleteConfirm(bourse: BourseModel): void {
    this.selectedBourse.set(bourse);
    this.isConfirmOpen.set(true);
  }

  closeDeleteConfirm(): void {
    this.isConfirmOpen.set(false);
    this.selectedBourse.set(null);
  }

  onDeleteBourse(): void {
    const bourse = this.selectedBourse();
    if (!bourse?.id) return;

    this.isDeleting.set(true);
    this.bourseService.deleteBourse(bourse.id.toString()).subscribe({
      next: () => {
        this.toastService.success('Bourse supprimée avec succès.');
        this.isDeleting.set(false);
        this.closeDeleteConfirm();
        this.loadBourses();
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.toastService.fromApiError(err, 'Erreur lors de la suppression de la bourse.');
      },
    });
  }
}
