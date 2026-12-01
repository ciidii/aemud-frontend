import {DatePipe, NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {
  LucideCheck,
  LucideEye,
  LucideKeyRound,
  LucideLock,
  LucideLockOpen,
  LucideRotateCcw,
  LucideUserPlus,
} from '@lucide/angular';
import {AemudSection, SectionScope, UserModel} from '../../../../core/models/user.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiDataTableComponent,
  UiDialogShellComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTableCellDirective,
  UiTableColumn,
  UiTableMobileCardDirective,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';
import {UserResponseDto, UserSearchParams, UserService, UserStats} from '../../services/user.service';
import {
  getRoleBadgeVariant,
  getRoleLabel,
  getSectionScopeBadgeVariant,
  getSectionScopeLabel,
  getSectionScopeShortLabel,
  parseBackendDateTime,
} from '../../utils/user-display.utils';

export type UserQuickSegment = 'ALL' | 'ACTIVE' | 'LOCKED' | 'FORCE_PWD';

@Component({
  selector: 'app-user-list',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiDataTableComponent,
    UiDialogShellComponent,
    UiTableCellDirective,
    UiTableMobileCardDirective,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideUserPlus,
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

  private readonly userService = inject(UserService);
  private readonly roleHttp = inject(RoleHttpService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sessionService = inject(SessionService);
  private readonly appStateService = inject(AppStateService);

  readonly users = signal<UserResponseDto[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly userStats = signal<UserStats | null>(null);

  // Filter signals
  readonly searchKeyword = signal('');
  readonly selectedRoles = signal<string[]>([]);
  readonly activeSegment = signal<UserQuickSegment>('ALL');
  readonly selectedScopeFilter = signal<SectionScope | 'ALL'>('ALL');

  // Lock confirmation modal
  readonly lockConfirmTarget = signal<UserResponseDto | null>(null);
  readonly lockSubmitting = signal(false);

  // Pagination
  readonly page = signal(1);
  readonly rpp = signal(10);
  readonly totalRecords = signal(0);
  readonly totalPages = signal(1);

  readonly isGlobalScope = this.sessionService.isGlobalScope();
  readonly canAccessMembers = this.sessionService.canAccessMembers();
  readonly currentUser: UserModel | null = this.sessionService.getCurrentUser();

  readonly globalHeaderSection = computed<AemudSection | null>(() =>
    this.isGlobalScope ? this.appStateService.restrictedSection() : null
  );

  readonly tabBadgeCount = computed<number | null>(() => {
    const stats = this.userStats();
    if (stats) return stats.totalUsers;
    const total = this.totalRecords();
    return total > 0 ? total : null;
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchKeyword().trim()) ||
      this.selectedRoles().length > 0 ||
      this.activeSegment() !== 'ALL' ||
      (this.isGlobalScope && !this.globalHeaderSection() && this.selectedScopeFilter() !== 'ALL')
  );

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Utilisateurs' },
  ];

  readonly columns: UiTableColumn[] = [
    { key: 'user', label: 'Utilisateur' },
    { key: 'roles', label: 'Rôles' },
    { key: 'sectionScope', label: 'Périmètre' },
    { key: 'status', label: 'État & Sécurité' },
    { key: 'lastLogin', label: 'Dernière connexion' },
    { key: 'actions', label: 'Actions', align: 'right' },
  ];

  readonly roleOptions = signal<{ value: string; label: string }[]>([
    { value: 'ADMIN', label: getRoleLabel('ADMIN') },
    { value: 'SECRETAIRE_GENERAL', label: getRoleLabel('SECRETAIRE_GENERAL') },
    { value: 'RESPONSABLE_STRUCTURE', label: getRoleLabel('RESPONSABLE_STRUCTURE') },
    { value: 'OPERATEUR_SAISIE', label: getRoleLabel('OPERATEUR_SAISIE') },
    { value: 'USER', label: getRoleLabel('USER') },
    { value: 'GUEST', label: getRoleLabel('GUEST') },
  ]);

  private initialized = false;
  private lastGlobalSectionSeen: AemudSection | null | undefined = undefined;

  constructor() {
    effect(() => {
      const globalSec = this.globalHeaderSection();
      if (!this.initialized) {
        this.lastGlobalSectionSeen = globalSec;
        return;
      }
      if (globalSec !== this.lastGlobalSectionSeen) {
        this.lastGlobalSectionSeen = globalSec;
        this.page.set(1);
        this.syncUrlParams();
        this.loadUsers();
      }
    });
  }

  canCreateUser(): boolean {
    return this.sessionService.canCreateUser();
  }

  canManageUserSecurity(user: UserResponseDto): boolean {
    const actor = this.sessionService.getCurrentUser();
    if (!actor || !this.sessionService.hasPermission('USER_MANAGE')) {
      return false;
    }
    if (user.id === actor.id) {
      return false;
    }
    if (user.roles.includes('SUPER_ADMIN')) {
      return false;
    }
    if (this.sessionService.isSuperAdmin()) {
      return true;
    }
    const targetIsAdmin = user.roles.includes('ADMIN');
    const actorIsAdminOnly = this.sessionService.isAdmin() && !this.sessionService.isSuperAdmin();
    return !(targetIsAdmin && actorIsAdminOnly);
  }

  ngOnInit(): void {
    this.loadRolesFilter();

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const keyword = params.get('keyword') ?? '';
        const rolesParam = params.get('roles') ?? '';
        const roles = rolesParam
          ? rolesParam
              .split(',')
              .map((r) => r.trim())
              .filter(Boolean)
          : [];
        const segmentRaw = params.get('segment') as UserQuickSegment | null;
        const segment: UserQuickSegment =
          segmentRaw === 'ACTIVE' || segmentRaw === 'LOCKED' || segmentRaw === 'FORCE_PWD'
            ? segmentRaw
            : 'ALL';
        const scopeParam = params.get('sectionScope') as SectionScope | null;
        const scopeFilter: SectionScope | 'ALL' =
          scopeParam === 'GLOBAL' || scopeParam === 'MASCULINE' || scopeParam === 'FEMININE'
            ? scopeParam
            : 'ALL';
        const pageNum = Number(params.get('page') ?? '1');
        const resolvedPage = !isNaN(pageNum) && pageNum > 0 ? pageNum : 1;

        const changed =
          !this.initialized ||
          keyword !== this.searchKeyword() ||
          JSON.stringify(roles) !== JSON.stringify(this.selectedRoles()) ||
          segment !== this.activeSegment() ||
          scopeFilter !== this.selectedScopeFilter() ||
          resolvedPage !== this.page();

        if (!changed) {
          return;
        }

        this.searchKeyword.set(keyword);
        this.selectedRoles.set(roles);
        this.activeSegment.set(segment);
        this.selectedScopeFilter.set(scopeFilter);
        this.page.set(resolvedPage);
        this.initialized = true;
        this.lastGlobalSectionSeen = this.globalHeaderSection();
        this.loadUsers();
      });
  }

  private loadRolesFilter(): void {
    this.roleHttp.getRoles().subscribe({
      next: (res) => {
        if (res.data && res.data.length > 0) {
          const filtered = res.data.filter((r) => r.name !== 'SUPER_ADMIN');
          this.roleOptions.set(
            filtered.map((r) => ({
              value: r.name,
              label: getRoleLabel(r.name),
            }))
          );
        }
      },
      error: () => {
        // Fallback conservé sur roleOptions par défaut
      },
    });
  }

  private resolveEffectiveScopeParam(): SectionScope | null {
    const globalSec = this.globalHeaderSection();
    if (globalSec) {
      return globalSec;
    }
    if (this.isGlobalScope && this.selectedScopeFilter() !== 'ALL') {
      return this.selectedScopeFilter() as SectionScope;
    }
    return null;
  }

  loadStats(): void {
    const scopeParam = this.globalHeaderSection() ?? null;
    this.userService.getUserStats(scopeParam).subscribe({
      next: (response) => {
        if (response.data) {
          this.userStats.set(response.data);
        }
      },
      error: (err) => {
        console.error('Erreur lors du chargement des statistiques: ', err);
      },
    });
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const params = this.buildSearchParams();

    this.userService.searchUsers(params).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.users.set(response.items || []);
        this.totalRecords.set(response.records);
        this.page.set(response.page);
        this.totalPages.set(response.pages);
        this.loadStats();
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Erreur lors du chargement des utilisateurs.');
      },
    });
  }

  applyFilters(): void {
    this.page.set(1);
    this.syncUrlParams();
    this.loadUsers();
  }

  setQuickSegment(segment: UserQuickSegment): void {
    if (this.activeSegment() === segment) return;
    this.activeSegment.set(segment);
    this.applyFilters();
  }

  toggleRole(role: string): void {
    const current = this.selectedRoles();
    if (current.includes(role)) {
      this.selectedRoles.set(current.filter((r) => r !== role));
    } else {
      this.selectedRoles.set([...current, role]);
    }
    this.applyFilters();
  }

  isRoleSelected(role: string): boolean {
    return this.selectedRoles().includes(role);
  }

  onScopeFilterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as SectionScope | 'ALL';
    this.selectedScopeFilter.set(val);
    this.applyFilters();
  }

  resetFilters(): void {
    this.searchKeyword.set('');
    this.selectedRoles.set([]);
    this.activeSegment.set('ALL');
    this.selectedScopeFilter.set('ALL');
    this.page.set(1);
    this.syncUrlParams();
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }
    this.page.set(page);
    this.syncUrlParams();
    this.loadUsers();
  }

  onPageSizeChange(newRpp: number): void {
    this.rpp.set(newRpp);
    this.page.set(1);
    this.syncUrlParams();
    this.loadUsers();
  }

  goToUserDetails(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    this.router.navigate(['/users/details', user.id]);
  }

  requestToggleLock(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    if (!this.canManageUserSecurity(user)) return;

    if (!user.locked) {
      this.lockConfirmTarget.set(user);
      return;
    }

    this.executeUnlock(user);
  }

  closeLockConfirm(): void {
    if (this.lockSubmitting()) return;
    this.lockConfirmTarget.set(null);
  }

  confirmLock(): void {
    const user = this.lockConfirmTarget();
    if (!user) return;
    this.lockSubmitting.set(true);
    this.userService.lockUser(user.id).subscribe({
      next: () => {
        this.lockSubmitting.set(false);
        this.lockConfirmTarget.set(null);
        this.toast.success('Compte utilisateur verrouillé.');
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.lockSubmitting.set(false);
        this.toast.fromApiError(err, 'Erreur lors du verrouillage du compte.');
      },
    });
  }

  private executeUnlock(user: UserResponseDto): void {
    this.userService.unlockUser(user.id).subscribe({
      next: () => {
        this.toast.success('Compte utilisateur déverrouillé.');
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.toast.fromApiError(err, 'Erreur lors du déverrouillage du compte.');
      },
    });
  }

  toggleForcePasswordChange(user: UserResponseDto, event?: Event): void {
    event?.stopPropagation();
    if (!this.canManageUserSecurity(user)) return;

    const newValue = !user.forcePasswordChange;
    this.userService.forcePasswordChange(user.id, newValue).subscribe({
      next: () => {
        this.toast.success(
          newValue
            ? 'Changement de mot de passe exigé à la prochaine connexion.'
            : 'Exigence de changement de mot de passe levée.'
        );
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.toast.fromApiError(
          err,
          'Erreur lors de la mise à jour du statut de changement de mot de passe.'
        );
      },
    });
  }

  formatRoleLabel(role: string): string {
    return getRoleLabel(role);
  }

  getRoleVariant(role: string): UiBadgeVariant {
    return getRoleBadgeVariant(role);
  }

  formatScopeLabel(scope?: SectionScope | null): string {
    return getSectionScopeLabel(scope);
  }

  formatScopeShortLabel(scope?: SectionScope | null): string {
    return getSectionScopeShortLabel(scope);
  }

  getScopeVariant(scope?: SectionScope | null): UiBadgeVariant {
    return getSectionScopeBadgeVariant(scope);
  }

  getLastLoginDate(user: UserResponseDto): Date | null {
    return parseBackendDateTime(user.userLoginHistoryDTO?.loginTime);
  }

  private buildSearchParams(): UserSearchParams {
    const trimmedKeyword = this.searchKeyword().trim();
    const segment = this.activeSegment();

    const params: UserSearchParams = {
      page: this.page(),
      rpp: this.rpp(),
      keyword: trimmedKeyword || undefined,
      roles: this.selectedRoles().length > 0 ? this.selectedRoles() : undefined,
      sectionScope: this.resolveEffectiveScopeParam(),
    };

    if (segment === 'ACTIVE') {
      params.locked = false;
    } else if (segment === 'LOCKED') {
      params.locked = true;
    } else if (segment === 'FORCE_PWD') {
      params.forcePasswordChange = true;
    }

    return params;
  }

  private syncUrlParams(): void {
    const keyword = this.searchKeyword().trim();
    const roles = this.selectedRoles();
    const segment = this.activeSegment();
    const scopeFilter = !this.globalHeaderSection() ? this.selectedScopeFilter() : 'ALL';
    const currentPage = this.page();

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        keyword: keyword || null,
        roles: roles.length > 0 ? roles.join(',') : null,
        segment: segment !== 'ALL' ? segment : null,
        sectionScope: scopeFilter !== 'ALL' ? scopeFilter : null,
        page: currentPage > 1 ? currentPage : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
