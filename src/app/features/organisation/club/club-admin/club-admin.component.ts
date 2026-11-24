import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { LucidePencil, LucidePlus, LucideSearch, LucideTrash2, LucideUsers } from '@lucide/angular';
import { Club } from '../../../../core/models/member-data.model';
import { NotificationService } from '../../../../core/services/notification.service';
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
  UiToolbarComponent,
} from '../../../../shared/ui';
import { ClubService } from '../../services/club.service';
import { ClubFormComponent } from '../club-form/club-form.component';

@Component({
  selector: 'app-club-admin',
  imports: [
    ClubFormComponent,
    UiSectionComponent,
    UiToolbarComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiDialogShellComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideUsers,
    LucidePlus,
    LucideSearch,
    LucidePencil,
    LucideTrash2,
  ],
  templateUrl: './club-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./club-admin.component.css'],
})
export class ClubAdminComponent implements OnInit {
  private readonly clubService = inject(ClubService);
  private readonly notificationService = inject(NotificationService);

  readonly clubs = signal<Club[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly sortDirection = signal<UiSortDirection>('asc');

  readonly isModalOpen = signal<boolean>(false);
  readonly isConfirmOpen = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isDeleting = signal<boolean>(false);
  readonly selectedClub = signal<Club | null>(null);

  readonly columns: UiTableColumn[] = [
    { key: 'name', label: 'Nom du club', sortable: true },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  readonly filteredClubs = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const dir = this.sortDirection();
    const base = term
      ? this.clubs().filter(c => c.name.toLowerCase().includes(term))
      : [...this.clubs()];

    if (!dir) return base;
    return [...base].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  ngOnInit(): void {
    this.loadClubs();
  }

  loadClubs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.clubService.getAllClubs().subscribe({
      next: list => {
        this.clubs.set(list ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de charger la liste des clubs.');
        this.loading.set(false);
      },
    });
  }

  toggleSort(colKey: string): void {
    if (colKey !== 'name') return;
    this.sortDirection.update(d => (d === 'asc' ? 'desc' : 'asc'));
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openClubModal(club: Club | null = null): void {
    this.selectedClub.set(club);
    this.isModalOpen.set(true);
  }

  closeClubModal(): void {
    this.isModalOpen.set(false);
    this.selectedClub.set(null);
  }

  onSaveClub(clubData: Club): void {
    this.isSaving.set(true);
    const saveOperation = clubData.id
      ? this.clubService.updateClub(clubData)
      : this.clubService.createClub({ name: clubData.name });

    saveOperation.subscribe({
      next: () => {
        this.notificationService.showSuccess(`Club ${clubData.id ? 'modifié' : 'créé'} avec succès.`);
        this.isSaving.set(false);
        this.closeClubModal();
        this.loadClubs();
      },
      error: () => {
        this.isSaving.set(false);
        this.notificationService.showError('Erreur lors de la sauvegarde du club.');
      },
    });
  }

  openDeleteConfirm(club: Club): void {
    this.selectedClub.set(club);
    this.isConfirmOpen.set(true);
  }

  closeDeleteConfirm(): void {
    this.isConfirmOpen.set(false);
    this.selectedClub.set(null);
  }

  onDeleteClub(): void {
    const club = this.selectedClub();
    if (!club?.id) return;

    this.isDeleting.set(true);
    this.clubService.deleteClub(club.id).subscribe({
      next: () => {
        this.notificationService.showSuccess('Club supprimé avec succès.');
        this.isDeleting.set(false);
        this.closeDeleteConfirm();
        this.loadClubs();
      },
      error: () => {
        this.isDeleting.set(false);
        this.notificationService.showError('Erreur lors de la suppression du club.');
      },
    });
  }
}
