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
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideTrash2,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import {Club} from '../../../../core/models/member-data.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiCardComponent} from '../../../../shared/ui/card/ui-card.component';
import {UiDialogShellComponent} from '../../../../shared/ui/dialog/ui-dialog-shell.component';
import {UiControlDirective} from '../../../../shared/ui/form-field/ui-control.directive';
import {UiToolbarComponent} from '../../../../shared/ui/page-shell/ui-toolbar.component';
import {UiSkeletonComponent} from '../../../../shared/ui/skeleton/ui-skeleton.component';
import {UiEmptyStateComponent} from '../../../../shared/ui/states/ui-empty-state.component';
import {UiErrorStateComponent} from '../../../../shared/ui/states/ui-error-state.component';
import {ClubService} from '../../services/club.service';
import {ClubFormComponent} from '../club-form/club-form.component';

@Component({
  selector: 'app-club-admin',
  imports: [
    ClubFormComponent,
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
    LucidePencil,
    LucidePlus,
    LucideRotateCcw,
    LucideSearch,
    LucideTrash2,
    LucideUsers,
    LucideX,
  ],
  templateUrl: './club-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./club-admin.component.css'],
})
export class ClubAdminComponent implements OnInit {
  private readonly clubService = inject(ClubService);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly clubs = signal<Club[]>([]);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly selectedClub = signal<Club | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly modalServerError = signal<{ field?: string; message: string } | null>(null);

  readonly canManageClubs = this.sessionService.canManageClubs();
  readonly canReadMembers = this.sessionService.hasPermission('MEMBER_READ');

  readonly clubsCount = computed(() => this.clubs().length);

  readonly filteredClubs = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return this.clubs()
      .filter((club) => !query || club.name.toLowerCase().includes(query))
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }) * dir);
  });

  readonly skeletonPlaceholders = [1, 2, 3, 4, 5, 6];

  ngOnInit(): void {
    this.loadClubs();
  }

  loadClubs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.clubService.getAllClubs().subscribe({
      next: (data) => {
        this.clubs.set(data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const parsed = this.toastService.fromApiError(
          err,
          'Impossible de charger la liste des clubs.'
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

  toggleSortDirection(): void {
    this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
  }

  openClubMembers(club: Club): void {
    if (!club.id || !this.canReadMembers) return;
    this.router.navigate(['/members/list-members'], {
      queryParams: { club: club.id },
    });
  }

  openClubModal(club: Club | null = null): void {
    this.selectedClub.set(club);
    this.modalServerError.set(null);
    this.isModalOpen.set(true);
  }

  closeClubModal(): void {
    if (this.isSaving()) return;
    this.isModalOpen.set(false);
    this.selectedClub.set(null);
    this.modalServerError.set(null);
  }

  onSaveClub(clubData: Club): void {
    this.isSaving.set(true);
    this.modalServerError.set(null);

    const isUpdate = Boolean(clubData.id);
    const request$ = isUpdate
      ? this.clubService.updateClub(clubData)
      : this.clubService.createClub({ name: clubData.name });

    request$.subscribe({
      next: () => {
        this.toastService.success(
          isUpdate ? 'Club modifié avec succès.' : 'Club créé avec succès.'
        );
        this.isSaving.set(false);
        this.closeClubModal();
        this.loadClubs();
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          "Erreur lors de l'enregistrement du club."
        );
        this.modalServerError.set({
          field: parsed.fieldErrors[0]?.field ?? 'name',
          message: parsed.message,
        });
      },
    });
  }

  openDeleteConfirm(club: Club): void {
    this.selectedClub.set(club);
    this.isConfirmOpen.set(true);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.isConfirmOpen.set(false);
    this.selectedClub.set(null);
  }

  onDeleteClub(): void {
    const club = this.selectedClub();
    if (!club?.id) return;

    this.isDeleting.set(true);
    this.clubService.deleteClub(club.id).subscribe({
      next: () => {
        this.toastService.success('Club supprimé avec succès.');
        this.isDeleting.set(false);
        this.closeDeleteConfirm();
        this.loadClubs();
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.toastService.fromApiError(err, 'Erreur lors de la suppression du club.');
      },
    });
  }
}
