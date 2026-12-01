import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {LucideKeyRound, LucidePlus, LucideShield, LucideUserPlus, LucideUsers} from '@lucide/angular';
import {SessionService} from '../../../../core/services/session.service';
import {
  UiBreadcrumbItem,
  UiButtonDirective,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {PermissionCatalogComponent} from '../permission-catalog/permission-catalog.component';
import {RoleManagementComponent} from '../role-management/role-management.component';
import {UserListComponent} from '../user-list/user-list.component';

type AccessTabId = 'users' | 'roles' | 'permissions';

@Component({
  selector: 'app-access-management-page',
  imports: [
    RouterLink,
    UserListComponent,
    RoleManagementComponent,
    PermissionCatalogComponent,
    UiButtonDirective,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    LucideUsers,
    LucideShield,
    LucideKeyRound,
    LucideUserPlus,
    LucidePlus,
  ],
  templateUrl: './access-management-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessManagementPageComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly userList = viewChild(UserListComponent);
  readonly roleManagement = viewChild(RoleManagementComponent);
  readonly permissionCatalog = viewChild(PermissionCatalogComponent);

  readonly canManageUsers = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageUsers();
  });

  readonly canCreateUser = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canCreateUser();
  });

  readonly canManageRoles = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageRoles();
  });

  readonly canEditRoles = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canEditRoles();
  });

  readonly activeTab = signal<AccessTabId>('users');

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Utilisateurs & Accès' },
  ];

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const requested = params.get('tab') as AccessTabId | null;
        this.activeTab.set(this.resolveAllowedTab(requested));
      });
  }

  onTabChange(tabId: string): void {
    const resolved = this.resolveAllowedTab(tabId as AccessTabId);
    this.activeTab.set(resolved);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: resolved === 'users' && this.canManageUsers() ? null : resolved },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openCreateRoleModal(): void {
    this.roleManagement()?.openCreateModal();
  }

  private resolveAllowedTab(requested: AccessTabId | null): AccessTabId {
    if (requested === 'roles' && this.canManageRoles()) {
      return 'roles';
    }
    if (requested === 'permissions' && this.canManageRoles()) {
      return 'permissions';
    }
    if (requested === 'users' && this.canManageUsers()) {
      return 'users';
    }
    return this.canManageUsers() ? 'users' : 'roles';
  }
}
