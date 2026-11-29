import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, inject, input, OnInit, signal} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {
  LucideCheck,
  LucideEye,
  LucideKeyRound,
  LucideLock,
  LucideLockOpen,
  LucideRotateCcw,
  LucideShieldCheck,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import {UserModel} from '../../../../core/models/user.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiDataTableComponent,
  UiKpiCardComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';
import {UserResponseDto, UserSearchParams, UserService, UserStats} from '../../services/user.service';

@Component({
  selector: 'app-user-list',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiKpiCardComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideUserPlus,
    LucideUsers,
    LucideShieldCheck,
    LucideLock,
    LucideLockOpen,
    LucideCheck,
    LucideRotateCcw,
    LucideEye,
    LucideKeyRound,
  ],
  templateUrl: './user-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./user-list.component.scss'],
})
export class UserListComponent implements OnInit {
  readonly embedded = input<boolean>(false);
  filterForm!: FormGroup;

  readonly users = signal<UserResponseDto[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly userStats = signal<UserStats | null>(null);
  readonly searchKeyword = signal('');

  // Pagination
  readonly page = signal(1);
  readonly rpp = signal(10);
  readonly totalRecords = signal(0);
  readonly totalPages = signal(1);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Utilisateurs' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'user', label: 'Utilisateur' },
    { key: 'roles', label: 'Rôles' },
    { key: 'sectionScope', label: 'Périmètre' },
    { key: 'status', label: 'Statut' },
    { key: 'security', label: 'Sécurité' },
    { key: 'memberId', label: 'Membre ID' },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  roleOptions = [
    { value: 'USER', label: 'Utilisateur' },
    { value: 'SECRETAIRE_GENERAL', label: 'SG' },
    { value: 'ADMIN', label: 'Amir / Admin' },
    { value: 'OPERATEUR_SAISIE', label: 'Opérateur saisie' },
    { value: 'RESPONSABLE_STRUCTURE', label: 'Responsable' },
    { value: 'GUEST', label: 'Invité' },
  ];

  currentUser: UserModel | null = null;

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly roleHttp = inject(RoleHttpService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);

  constructor() {
    this.currentUser = this.sessionService.getCurrentUser();
  }

  canCreateUser(): boolean {
    return this.sessionService.canCreateUser();
  }

  canLockOrUnlock(user: UserResponseDto): boolean {
    if (!this.currentUser || !this.sessionService.hasPermission('USER_MANAGE')) {
      return false;
    }
    if (user.id === this.currentUser.id) {
      return false;
    }

    const targetIsSuperAdmin = user.roles.includes('SUPER_ADMIN');
    if (targetIsSuperAdmin) {
      return false;
    }

    if (this.sessionService.isSuperAdmin()) {
      return true;
    }

    const targetIsAdmin = user.roles.includes('ADMIN');
    const currentUserIsAdminOnly = this.sessionService.isAdmin() && !this.sessionService.isSuperAdmin();
    if (targetIsAdmin && currentUserIsAdminOnly) {
      return false;
    }

    return true;
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      keyword: [''],
      roles: [[]],
      locked: ['all'],
      forcePasswordChange: ['all'],
    });

    this.loadRolesFilter();
    this.loadUsers();
    this.loadStats();
  }

  private loadRolesFilter(): void {
    this.roleHttp.getRoles().subscribe({
      next: res => {
        if (res.data && res.data.length > 0) {
          this.roleOptions = res.data.map(r => ({
            value: r.name,
            label: r.name === 'SECRETAIRE_GENERAL' ? 'SG' : r.name,
          }));
        }
      },
      error: () => {
        // Fallback conservé sur roleOptions par défaut
      },
    });
  }

  loadStats(): void {
    this.userService.getUserStats().subscribe({
      next: response => {
        if (response.data) {
          this.userStats.set(response.data);
        }
      },
      error: err => {
        console.error('Erreur lors du chargement des statistiques: ', err);
      },
    });
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const params = this.buildSearchParams();

    this.userService.searchUsers(params).subscribe({
      next: response => {
        this.loading.set(false);
        this.users.set(response.items || []);
        this.totalRecords.set(response.records);
        this.page.set(response.page);
        this.totalPages.set(response.pages);
        this.loadStats();
      },
      error: err => {
        this.loading.set(false);
        console.error(err);
        this.errorMessage.set('Erreur lors du chargement des utilisateurs.');
      },
    });
  }

  applyFilters(): void {
    this.page.set(1);
    this.loadUsers();
  }

  resetFilters(): void {
    this.searchKeyword.set('');
    this.filterForm.reset({
      keyword: '',
      roles: [],
      locked: 'all',
      forcePasswordChange: 'all',
    });
    this.page.set(1);
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }
    this.page.set(page);
    this.loadUsers();
  }

  onPageSizeChange(newRpp: number): void {
    this.rpp.set(newRpp);
    this.page.set(1);
    this.loadUsers();
  }

  goToUserDetails(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    this.router.navigate(['/users/details', user.id]);
  }

  toggleLock(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    const action$ = user.locked
      ? this.userService.unlockUser(user.id)
      : this.userService.lockUser(user.id);

    action$.subscribe({
      next: () => {
        this.toast.success(user.locked ? 'Utilisateur déverrouillé.' : 'Utilisateur verrouillé.');
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.toast.fromApiError(err, 'Erreur lors de la mise à jour du statut de verrouillage.');
      },
    });
  }

  toggleForcePasswordChange(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    const newValue = !user.forcePasswordChange;
    this.userService.forcePasswordChange(user.id, newValue).subscribe({
      next: () => {
        this.toast.success('Statut de changement de mot de passe mis à jour.');
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.toast.fromApiError(err, 'Erreur lors de la mise à jour du statut de changement de mot de passe.');
      },
    });
  }

  toggleRole(role: string): void {
    const roles: string[] = this.filterForm.get('roles')?.value || [];

    if (roles.includes(role)) {
      this.filterForm.get('roles')?.setValue(roles.filter(r => r !== role));
    } else {
      this.filterForm.get('roles')?.setValue([...roles, role]);
    }
  }

  isRoleSelected(role: string): boolean {
    const roles: string[] = this.filterForm.get('roles')?.value || [];
    return roles.includes(role);
  }

  getRoleBadgeVariant(role: string): UiBadgeVariant {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'danger';
      case 'ADMIN':
        return 'gold';
      case 'USER':
        return 'brand';
      default:
        return 'neutral';
    }
  }

  private buildSearchParams(): UserSearchParams {
    const formValue = this.filterForm.value;
    const trimmedKeyword = this.searchKeyword().trim();

    const params: UserSearchParams = {
      page: this.page(),
      rpp: this.rpp(),
      keyword: trimmedKeyword || undefined,
      roles: formValue.roles && formValue.roles.length ? formValue.roles : undefined,
    };

    if (formValue.locked !== 'all') {
      params.locked = formValue.locked === 'true';
    }

    if (formValue.forcePasswordChange !== 'all') {
      params.forcePasswordChange = formValue.forcePasswordChange === 'true';
    }

    return params;
  }
}
