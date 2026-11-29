import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {
  LucideCheck,
  LucideKeyRound,
  LucideLock,
  LucidePencil,
  LucidePlus,
  LucideShield,
  LucideShieldCheck,
  LucideTrash,
} from '@lucide/angular';
import {forkJoin} from 'rxjs';
import {PermissionDto, RoleDto, RoleRequestDto} from '../../../../core/models/user.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiDataTableComponent,
  UiDialogShellComponent,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';

interface PermissionGroup {
  module: string;
  permissions: PermissionDto[];
}

@Component({
  selector: 'app-role-management',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiDialogShellComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    LucideShield,
    LucideShieldCheck,
    LucideKeyRound,
    LucidePlus,
    LucidePencil,
    LucideTrash,
    LucideLock,
    LucideCheck,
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

  readonly showRoleModal = signal(false);
  readonly showDeleteModal = signal(false);
  readonly saving = signal(false);
  readonly editingRole = signal<RoleDto | null>(null);
  readonly deletingRole = signal<RoleDto | null>(null);
  readonly selectedPermissions = signal<Set<string>>(new Set());

  readonly canManageRoles = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canEditRoles();
  });

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Utilisateurs', link: '/users' },
    { label: 'Rôles & Permissions' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'name', label: 'Rôle' },
    { key: 'type', label: 'Nature' },
    { key: 'permissionsCount', label: 'Permissions' },
    { key: 'usersCount', label: 'Utilisateurs' },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  readonly filteredRoles = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.roles();
    if (!q) return list;
    return list.filter(
      r => r.name.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q)
    );
  });

  readonly permissionGroups = computed<PermissionGroup[]>(() => {
    const groups = new Map<string, PermissionDto[]>();
    for (const perm of this.permissionsCatalog()) {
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
      permissions: this.roleHttp.getPermissions(),
    }).subscribe({
      next: ({ roles, permissions }) => {
        this.roles.set(roles.data ?? []);
        this.permissionsCatalog.set(permissions.data ?? []);
        this.loading.set(false);
      },
      error: err => {
        console.error(err);
        this.errorMessage.set('Impossible de charger les rôles et permissions.');
        this.loading.set(false);
      },
    });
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
    this.showRoleModal.set(true);
  }

  closeRoleModal(): void {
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
    return group.permissions.length > 0 && group.permissions.every(p => selected.has(p.code));
  }

  toggleGroup(group: PermissionGroup): void {
    const next = new Set(this.selectedPermissions());
    if (this.isGroupFullySelected(group)) {
      group.permissions.forEach(p => next.delete(p.code));
    } else {
      group.permissions.forEach(p => next.add(p.code));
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
      error: err => {
        this.saving.set(false);
        console.error(err);
        this.toast.error(err?.error?.message ?? "Erreur lors de l'enregistrement du rôle.");
      },
    });
  }

  openDeleteModal(role: RoleDto): void {
    this.deletingRole.set(role);
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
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
      error: err => {
        this.saving.set(false);
        console.error(err);
        this.toast.error(err?.error?.message ?? 'Impossible de supprimer ce rôle.');
      },
    });
  }
}
