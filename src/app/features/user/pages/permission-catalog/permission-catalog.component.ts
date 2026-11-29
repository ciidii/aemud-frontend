import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {LucideKeyRound, LucideSearch, LucideShieldCheck} from '@lucide/angular';
import {forkJoin} from 'rxjs';
import {PermissionDto, RoleDto} from '../../../../core/models/user.model';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiControlDirective,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';

interface PermissionModuleGroup {
  module: string;
  items: { permission: PermissionDto; grantedByRoles: RoleDto[] }[];
}

@Component({
  selector: 'app-permission-catalog',
  imports: [
    FormsModule,
    UiSectionComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiControlDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiEmptyStateComponent,
    LucideKeyRound,
    LucideSearch,
    LucideShieldCheck,
  ],
  templateUrl: './permission-catalog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PermissionCatalogComponent implements OnInit {
  private readonly roleHttp = inject(RoleHttpService);
  private readonly toast = inject(ToastService);

  readonly permissions = signal<PermissionDto[]>([]);
  readonly roles = signal<RoleDto[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly selectedModule = signal<string>('ALL');

  readonly availableModules = computed<string[]>(() => {
    const seen = new Set<string>();
    for (const perm of this.permissions()) {
      seen.add(perm.module);
    }
    return Array.from(seen);
  });

  readonly groupedPermissions = computed<PermissionModuleGroup[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const moduleFilter = this.selectedModule();
    const allRoles = this.roles();

    const groups = new Map<string, { permission: PermissionDto; grantedByRoles: RoleDto[] }[]>();

    for (const perm of this.permissions()) {
      if (moduleFilter !== 'ALL' && perm.module !== moduleFilter) {
        continue;
      }
      if (
        query &&
        !perm.code.toLowerCase().includes(query) &&
        !perm.label.toLowerCase().includes(query) &&
        !(perm.description ?? '').toLowerCase().includes(query) &&
        !perm.module.toLowerCase().includes(query)
      ) {
        continue;
      }

      const grantedByRoles = allRoles.filter(
        role => role.name === 'SUPER_ADMIN' || (role.permissions ?? []).includes(perm.code)
      );

      const existing = groups.get(perm.module);
      if (existing) {
        existing.push({ permission: perm, grantedByRoles });
      } else {
        groups.set(perm.module, [{ permission: perm, grantedByRoles }]);
      }
    }

    return Array.from(groups.entries()).map(([module, items]) => ({ module, items }));
  });

  ngOnInit(): void {
    this.loadCatalog();
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      permissions: this.roleHttp.getPermissions(),
      roles: this.roleHttp.getRoles(),
    }).subscribe({
      next: ({permissions, roles}) => {
        this.permissions.set(permissions.data ?? []);
        this.roles.set(roles.data ?? []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set('Impossible de charger le catalogue des permissions.');
        this.toast.fromApiError(err, 'Erreur lors du chargement du catalogue des permissions.');
        this.loading.set(false);
      },
    });
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedModule.set('ALL');
  }
}
