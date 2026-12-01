import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {
  LucideArrowUpDown,
  LucideAward,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import {BourseModel} from '../../../../core/models/bourse.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiCardComponent,
  UiControlDirective,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiSkeletonComponent,
  UiToolbarComponent,
} from '../../../../shared/ui';
import {BourseService} from '../../services/bourse.service';
import {BourseFormComponent} from '../bourse-form/bourse-form.component';

type BourseSortField = 'libelle' | 'montant';

@Component({
  selector: 'app-bourse-admin',
  imports: [
    BourseFormComponent,
    UiToolbarComponent,
    UiCardComponent,
    UiControlDirective,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    UiDialogShellComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideArrowUpDown,
    LucideAward,
    LucidePlus,
    LucidePencil,
    LucideRotateCcw,
    LucideSearch,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './bourse-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./bourse-admin.component.css'],
})
export class BourseAdminComponent implements OnInit {
  private readonly bourseService = inject(BourseService);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);

  readonly bourses = signal<BourseModel[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly sortField = signal<BourseSortField>('libelle');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly selectedBourse = signal<BourseModel | null>(null);
  readonly modalServerError = signal<{ field?: string; message: string } | null>(null);

  readonly canManageBourses = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('BOURSE_MANAGE');
  });

  readonly boursesCount = computed(() => this.bourses().length);

  readonly skeletonPlaceholders = [1, 2, 3, 4, 5, 6];

  readonly filteredBourses = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const field = this.sortField();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return this.bourses()
      .filter((b) => !term || b.libelle.toLowerCase().includes(term))
      .slice()
      .sort((a, b) => {
        const cmp =
          field === 'montant'
            ? (a.montant ?? 0) - (b.montant ?? 0)
            : a.libelle.localeCompare(b.libelle, 'fr', { sensitivity: 'base' });
        return cmp * dir;
      });
  });

  ngOnInit(): void {
    this.loadBourses();
  }

  loadBourses(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.bourseService.getAllBourses().subscribe({
      next: (list) => {
        this.bourses.set(list ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const parsed = this.toastService.fromApiError(
          err,
          'Impossible de charger la liste des bourses.'
        );
        this.errorMessage.set(parsed.message);
        this.loading.set(false);
      },
    });
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value ?? '');
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  setSortField(field: BourseSortField): void {
    if (this.sortField() === field) {
      this.toggleSortDirection();
    } else {
      this.sortField.set(field);
      this.sortDirection.set('asc');
    }
  }

  toggleSortDirection(): void {
    this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
  }

  formatAmountFcfa(montant?: number | null): string {
    const amount = Number.isFinite(montant) ? Math.round(montant ?? 0) : 0;
    return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
  }

  openBourseModal(bourse: BourseModel | null = null): void {
    if (!this.canManageBourses()) return;
    this.selectedBourse.set(bourse);
    this.modalServerError.set(null);
    this.isModalOpen.set(true);
  }

  closeBourseModal(): void {
    if (this.isSaving()) return;
    this.isModalOpen.set(false);
    this.selectedBourse.set(null);
    this.modalServerError.set(null);
  }

  onSaveBourse(bourseData: BourseModel): void {
    this.isSaving.set(true);
    this.modalServerError.set(null);
    const saveOperation = bourseData.id
      ? this.bourseService.updateBourse(bourseData)
      : this.bourseService.createBourse({
          libelle: bourseData.libelle,
          montant: bourseData.montant,
          id: 0,
        });

    saveOperation.subscribe({
      next: () => {
        this.toastService.success(`Bourse ${bourseData.id ? 'modifiée' : 'créée'} avec succès.`);
        this.isSaving.set(false);
        this.closeBourseModal();
        this.loadBourses();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          'Erreur lors de la sauvegarde de la bourse.'
        );
        this.modalServerError.set({
          field: parsed.fieldErrors[0]?.field || 'libelle',
          message: parsed.message,
        });
      },
    });
  }

  openDeleteConfirm(bourse: BourseModel): void {
    if (!this.canManageBourses()) return;
    this.selectedBourse.set(bourse);
    this.isConfirmOpen.set(true);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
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
