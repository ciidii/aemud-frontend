import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {
  LucideArrowRight,
  LucideArrowUpDown,
  LucideCheck,
  LucideKeyRound,
  LucideLock,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideShield,
  LucideShieldCheck,
  LucideTrash,
  LucideX,
} from '@lucide/angular';
import {catchError, forkJoin, of} from 'rxjs';
import {ResponseEntityApi} from '../../../../core/models/response-entity-api';
import {PermissionDto, RoleDto, RoleRequestDto} from '../../../../core/models/user.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiCardComponent,
  UiControlDirective,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSkeletonComponent,
  UiToolbarComponent,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';
import {getRoleLabel} from '../../utils/user-display.utils';

interface PermissionGroup {
  module: string;
  permissions: PermissionDto[];
}

type RoleNatureFilter = 'ALL' | 'SYSTEM' | 'CUSTOM';

@Component({
  selector: 'app-role-management',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiCardComponent,
    UiToolbarComponent,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    UiDialogShellComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    LucideArrowRight,
    LucideArrowUpDown,
    LucideShield,
    LucideShieldCheck,
    LucideKeyRound,
    LucidePlus,
    LucidePencil,
    LucideRotateCcw,
    LucideSearch,
    LucideTrash,
    LucideLock,
    LucideCheck,
    LucideX,
  ],
  templateUrl: './role-management.component.html',
  styleUrls: ['./role-management.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleManagementComponent implements OnInit {
  readonly embedded = input<boolean>(false);
  private readonly roleHttp = inject(RoleHttpService);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly roles = signal<RoleDto[]>([]);
  readonly permissionsCatalog = signal<PermissionDto[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly natureFilter = signal<RoleNatureFilter>('ALL');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly showRoleModal = signal(false);
  readonly showDeleteModal = signal(false);
  readonly saving = signal(false);
  readonly editingRole = signal<RoleDto | null>(null);
  readonly deletingRole = signal<RoleDto | null>(null);
  readonly selectedPermissions = signal<Set<string>>(new Set());
  readonly modalPermissionQuery = signal('');

  readonly canManageRoles = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canEditRoles();
  });

  readonly canReadUsers = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageUsers();
  });

  readonly rolesCount = computed(() => this.roles().length);

  readonly hasLocalFilters = computed(
    () => Boolean(this.searchQuery().trim()) || this.natureFilter() !== 'ALL'
  );

  readonly natureOptions: { value: RoleNatureFilter; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    { value: 'SYSTEM', label: 'Système' },
    { value: 'CUSTOM', label: 'Personnalisés' },
  ];

  readonly skeletonPlaceholders = [1, 2, 3, 4, 5, 6];

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Utilisateurs', link: '/users' },
    { label: 'Rôles & Permissions' },
  ];

  readonly filteredRoles = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const nature = this.natureFilter();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return this.roles()
      .filter((r) => {
        if (nature === 'SYSTEM' && !r.systemRole) return false;
        if (nature === 'CUSTOM' && r.systemRole) return false;
        if (!q) return true;
        const readableLabel = getRoleLabel(r.name).toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          readableLabel.includes(q) ||
          (r.description ?? '').toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        if (a.name === 'SUPER_ADMIN') return -1;
        if (b.name === 'SUPER_ADMIN') return 1;
        return getRoleLabel(a.name).localeCompare(getRoleLabel(b.name), 'fr', { sensitivity: 'base' }) * dir;
      });
  });

  readonly permissionGroups = computed<PermissionGroup[]>(() => {
    const query = this.modalPermissionQuery().trim().toLowerCase();
    const groups = new Map<string, PermissionDto[]>();
    for (const perm of this.permissionsCatalog()) {
      if (
        query &&
        !perm.code.toLowerCase().includes(query) &&
        !perm.label.toLowerCase().includes(query) &&
        !perm.module.toLowerCase().includes(query)
      ) {
        continue;
      }
      const existing = groups.get(perm.module) ?? [];
      existing.push(perm);
      groups.set(perm.module, existing);
    }
    return Array.from(groups.entries()).map(([module, permissions]) => ({
      module,
      permissions,
    }));
  });

  roleForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      roles: this.roleHttp.getRoles(),
      permissions: this.roleHttp.getPermissions().pipe(
        catchError(() =>
          of({ status: 'OK', result: 'SUCCESS', error: null, data: [] as PermissionDto[] } as unknown as ResponseEntityApi<PermissionDto[]>)
        )
      ),
    }).subscribe({
      next: ({ roles, permissions }) => {
        this.roles.set(roles.data ?? []);
        this.permissionsCatalog.set(permissions.data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const parsed = this.toast.fromApiError(err, 'Impossible de charger les rôles et permissions.');
        this.errorMessage.set(parsed.message);
        this.loading.set(false);
      },
    });
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value ?? '');
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  resetLocalFilters(): void {
    this.searchQuery.set('');
    this.natureFilter.set('ALL');
  }

  toggleSortDirection(): void {
    this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
  }

  formatRoleLabel(roleName: string): string {
    return getRoleLabel(roleName);
  }

  canEditRole(role: RoleDto): boolean {
    return this.canManageRoles() && role.name !== 'SUPER_ADMIN';
  }

  canDeleteRole(role: RoleDto): boolean {
    return this.canManageRoles() && !role.systemRole && role.userCount === 0;
  }

  openCreateModal(): void {
    this.editingRole.set(null);
    this.roleForm.reset({ name: '', description: '' });
    this.roleForm.get('name')?.enable();
    this.selectedPermissions.set(new Set());
    this.modalPermissionQuery.set('');
    this.showRoleModal.set(true);
  }

  openEditModal(role: RoleDto): void {
    this.editingRole.set(role);
    this.roleForm.reset({
      name: role.name,
      description: role.description ?? '',
    });
    if (role.systemRole) {
      this.roleForm.get('name')?.disable();
    } else {
      this.roleForm.get('name')?.enable();
    }
    this.selectedPermissions.set(new Set(role.permissions ?? []));
    this.modalPermissionQuery.set('');
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
    if (this.saving()) return;
    this.showRoleModal.set(false);
  }

  isPermissionSelected(code: string): boolean {
    return this.selectedPermissions().has(code);
  }

  togglePermission(code: string): void {
    const next = new Set(this.selectedPermissions());
    if (next.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }
    this.selectedPermissions.set(next);
  }

  isGroupFullySelected(group: PermissionGroup): boolean {
    const selected = this.selectedPermissions();
    return group.permissions.length > 0 && group.permissions.every((p) => selected.has(p.code));
  }

  toggleGroup(group: PermissionGroup): void {
    const next = new Set(this.selectedPermissions());
    if (this.isGroupFullySelected(group)) {
      group.permissions.forEach((p) => next.delete(p.code));
    } else {
      group.permissions.forEach((p) => next.add(p.code));
    }
    this.selectedPermissions.set(next);
  }

  saveRole(): void {
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const editing = this.editingRole();
    const rawValues = this.roleForm.getRawValue();
    const payload: RoleRequestDto = {
      name: rawValues.name,
      description: rawValues.description,
      permissions: Array.from(this.selectedPermissions()),
    };

    const request$ = editing
      ? this.roleHttp.updateRole(editing.id, payload)
      : this.roleHttp.createRole(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeRoleModal();
        this.toast.success(editing ? 'Rôle mis à jour avec succès.' : 'Rôle créé avec succès.');
        this.loadData();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.toast.fromApiError(err, "Erreur lors de l'enregistrement du rôle.");
      },
    });
  }

  openDeleteModal(role: RoleDto): void {
    this.deletingRole.set(role);
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    if (this.saving()) return;
    this.showDeleteModal.set(false);
    this.deletingRole.set(null);
  }

  confirmDelete(): void {
    const role = this.deletingRole();
    if (!role) return;

    this.saving.set(true);
    this.roleHttp.deleteRole(role.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeDeleteModal();
        this.toast.success(`Rôle « ${role.name} » supprimé.`);
        this.loadData();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.toast.fromApiError(err, 'Impossible de supprimer ce rôle.');
      },
    });
  }
}
