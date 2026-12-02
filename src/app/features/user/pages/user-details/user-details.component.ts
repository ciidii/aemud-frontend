import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideCheck,
  LucideCpu,
  LucideExternalLink,
  LucideEye,
  LucideKeyRound,
  LucideLock,
  LucideLockOpen,
  LucideMinus,
  LucideMoon,
  LucidePalette,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSearch,
  LucideShield,
  LucideShieldCheck,
  LucideShieldLock,
  LucideSun,
  LucideTrash,
  LucideUser,
  LucideUserCheck,
  LucideX,
} from '@lucide/angular';
import {UAParser} from 'ua-parser-js';
import {
  PermissionDto,
  PermissionOverrideEffect,
  SectionScope,
  UserModel,
  UserPermissionOverrideDto,
} from '../../../../core/models/user.model';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {SessionService} from '../../../../core/services/session.service';
import {ThemeService} from '../../../../core/services/theme.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  getControlError,
  hasControlError,
  passwordMatchValidator,
} from '../../../../core/utils/form-error.utils';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiListComponent,
  UiListRowComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {RoleHttpService} from '../../services/role.service';
import {UserResponseDto, UserService} from '../../services/user.service';
import {
  getRoleBadgeVariant,
  getRoleDescription,
  getRoleLabel,
  getSectionScopeBadgeVariant,
  getSectionScopeLabel,
} from '../../utils/user-display.utils';

@Component({
  selector: 'app-user-details',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiSectionComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiListComponent,
    UiListRowComponent,
    UiCalloutComponent,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiControlDirective,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    UiDialogShellComponent,
    UiFormFieldComponent,
    LucideArrowLeft,
    LucideArrowRight,
    LucideLock,
    LucideLockOpen,
    LucideKeyRound,
    LucideTrash,
    LucideUserCheck,
    LucideExternalLink,
    LucideShieldCheck,
    LucidePencil,
    LucideCpu,
    LucideUser,
    LucideShieldLock,
    LucideShield,
    LucideEye,
    LucideCheck,
    LucidePlus,
    LucideMinus,
    LucideRotateCcw,
    LucideSearch,
    LucidePalette,
    LucideSun,
    LucideMoon,
    LucideX,
  ],
  templateUrl: './user-details.component.html',
  styleUrls: ['./user-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe],
})
export class UserDetailsComponent implements OnInit {
  readonly user = signal<UserResponseDto | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly showPasswordModal = signal(false);
  readonly showDeleteModal = signal(false);
  readonly passwordLoading = signal(false);
  readonly isDeleting = signal(false);
  readonly isUpdatingSecurity = signal(false);

  readonly isSuperAdmin = signal(false);
  readonly canManageUsers = signal(false);
  readonly canManageStatus = signal(false);
  readonly canAssignRoles = signal(false);
  readonly canDeleteUsers = signal(false);
  readonly canManageUserPermissions = signal(false);
  readonly canReadPermissionsCatalog = signal(false);
  readonly canAccessMembers = signal(false);
  readonly isSelfProfile = signal(false);
  readonly activeTab = signal<string>('compte');

  readonly permissionsCatalog = signal<PermissionDto[]>([]);
  readonly isLoadingPermissions = signal(false);
  readonly permissionsError = signal<string | null>(null);
  readonly isSavingOverrides = signal(false);
  readonly overrideDraft = signal<Record<string, PermissionOverrideEffect>>({});
  readonly permissionSearch = signal('');
  readonly selectedPermissionModule = signal<string>('ALL');

  readonly availablePermissionModules = computed<string[]>(() => {
    const seen = new Set<string>();
    for (const perm of this.permissionsCatalog()) {
      seen.add(perm.module);
    }
    return Array.from(seen);
  });

  readonly groupedPermissions = computed<{ module: string; permissions: PermissionDto[] }[]>(() => {
    const query = this.permissionSearch().trim().toLowerCase();
    const modFilter = this.selectedPermissionModule();
    const groups = new Map<string, PermissionDto[]>();

    for (const perm of this.permissionsCatalog()) {
      if (modFilter !== 'ALL' && perm.module !== modFilter) {
        continue;
      }
      if (
        query &&
        !perm.code.toLowerCase().includes(query) &&
        !perm.label.toLowerCase().includes(query) &&
        !perm.module.toLowerCase().includes(query)
      ) {
        continue;
      }
      const existing = groups.get(perm.module);
      if (existing) {
        existing.push(perm);
      } else {
        groups.set(perm.module, [perm]);
      }
    }
    return Array.from(groups.entries()).map(([module, permissions]) => ({ module, permissions }));
  });

  readonly overrideCount = computed(() => Object.keys(this.overrideDraft()).length);

  readonly hasUnsavedOverrides = computed(() => {
    const current = this.user()?.permissionOverrides ?? [];
    const currentMap: Record<string, PermissionOverrideEffect> = {};
    for (const item of current) {
      currentMap[item.permissionCode] = item.effect;
    }
    const draft = this.overrideDraft();
    const currentKeys = Object.keys(currentMap).sort();
    const draftKeys = Object.keys(draft).sort();
    if (currentKeys.length !== draftKeys.length) {
      return true;
    }
    return currentKeys.some(
      (key, index) => key !== draftKeys[index] || currentMap[key] !== draft[key]
    );
  });

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => {
    if (this.isSelfProfile() || !this.canManageUsers()) {
      return [{ label: 'Mon Espace' }];
    }
    const u = this.user();
    return [
      { label: 'Administration' },
      { label: 'Utilisateurs', link: '/users' },
      { label: u?.memberFullName || u?.username || 'Détails' },
    ];
  });

  readonly backRoute = computed<string>(() =>
    this.isSelfProfile() || !this.canManageUsers()
      ? this.sessionService.getDefaultLandingRoute()
      : '/users'
  );

  readonly backEyebrow = computed<string>(() =>
    this.isSelfProfile() || !this.canManageUsers() ? 'Retour' : 'Retour aux utilisateurs'
  );

  passwordForm!: FormGroup;
  currentUser: UserModel | null = null;
  private userIdParam: string | null = null;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);
  private readonly roleHttpService = inject(RoleHttpService);
  private readonly toast = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);
  private readonly fb = inject(FormBuilder);
  private readonly sessionService = inject(SessionService);
  readonly themeService = inject(ThemeService);
  private readonly datePipe = inject(DatePipe);

  constructor() {
    this.initPasswordForm();
    this.currentUser = this.sessionService.getCurrentUser();
    this.isSuperAdmin.set(this.sessionService.isSuperAdmin());
    this.canManageUsers.set(this.sessionService.canManageUsers());
    this.canManageStatus.set(this.sessionService.hasPermission('USER_MANAGE'));
    this.canAssignRoles.set(this.sessionService.hasPermission('USER_ASSIGN_ROLES'));
    this.canDeleteUsers.set(this.sessionService.hasPermission('USER_DELETE'));
    this.canManageUserPermissions.set(this.sessionService.canManageUserPermissions());
    this.canReadPermissionsCatalog.set(
      this.sessionService.isSuperAdmin() ||
        this.sessionService.hasPermission('ROLE_READ') ||
        this.sessionService.hasPermission('ROLE_MANAGE') ||
        this.sessionService.hasPermission('USER_PERMISSION_MANAGE')
    );
    this.canAccessMembers.set(this.sessionService.canAccessMembers());
  }

  ngOnInit(): void {
    this.userIdParam = this.route.snapshot.paramMap.get('id');
    const selfMode = Boolean(this.route.snapshot.data['selfProfile']) || !this.userIdParam;
    this.isSelfProfile.set(selfMode);

    if (selfMode) {
      const requestedTab = this.route.snapshot.queryParamMap.get('tab');
      if (
        requestedTab === 'apparence' ||
        requestedTab === 'systeme' ||
        requestedTab === 'compte' ||
        requestedTab === 'permissions'
      ) {
        this.activeTab.set(requestedTab);
      }
      this.loadCurrentProfile();
    } else if (this.userIdParam) {
      const requestedTab = this.route.snapshot.queryParamMap.get('tab');
      if (requestedTab === 'systeme' || requestedTab === 'permissions' || requestedTab === 'compte') {
        this.activeTab.set(requestedTab);
      }
      this.loadUser(this.userIdParam);
    } else {
      this.error.set('Identifiant utilisateur manquant.');
    }

    if (this.canReadPermissionsCatalog()) {
      this.loadPermissionsCatalog();
    }
  }

  loadPermissionsCatalog(): void {
    this.isLoadingPermissions.set(true);
    this.permissionsError.set(null);
    this.roleHttpService
      .getPermissions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resp) => {
          this.permissionsCatalog.set(resp.data ?? []);
          this.isLoadingPermissions.set(false);
        },
        error: (err: unknown) => {
          const parsed = this.toast.fromApiError(
            err,
            'Impossible de charger le catalogue des permissions.'
          );
          this.permissionsError.set(
            parsed?.message ?? 'Impossible de charger le catalogue des permissions.'
          );
          this.isLoadingPermissions.set(false);
        },
      });
  }

  private syncOverrideDraft(userDto: UserResponseDto): void {
    const map: Record<string, PermissionOverrideEffect> = {};
    for (const override of userDto.permissionOverrides ?? []) {
      map[override.permissionCode] = override.effect;
    }
    this.overrideDraft.set(map);
  }

  loadCurrentProfile(): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getCurrentUserProfile().subscribe({
      next: (response) => {
        this.user.set(response.data);
        this.syncOverrideDraft(response.data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set('Impossible de charger votre profil utilisateur.');
        this.toast.fromApiError(err, 'Impossible de charger votre profil utilisateur.');
        this.loading.set(false);
      },
    });
  }

  loadUser(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getUserById(id).subscribe({
      next: (response) => {
        this.user.set(response.data);
        this.syncOverrideDraft(response.data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set("Impossible de charger les détails de l'utilisateur.");
        this.toast.fromApiError(err, "Impossible de charger les détails de l'utilisateur.");
        this.loading.set(false);
      },
    });
  }

  retryLoad(): void {
    if (this.isSelfProfile()) {
      this.loadCurrentProfile();
    } else if (this.userIdParam) {
      this.loadUser(this.userIdParam);
    }
  }

  toggleLock(): void {
    const u = this.user();
    if (!u || this.isUpdatingSecurity()) return;

    this.isUpdatingSecurity.set(true);
    const action$ = u.locked ? this.userService.unlockUser(u.id) : this.userService.lockUser(u.id);

    action$.subscribe({
      next: () => {
        this.isUpdatingSecurity.set(false);
        this.toast.success(u.locked ? 'Utilisateur déverrouillé.' : 'Utilisateur verrouillé.');
        this.loadUser(u.id);
      },
      error: (err: unknown) => {
        this.isUpdatingSecurity.set(false);
        this.toast.fromApiError(err, 'Erreur lors de la mise à jour du statut.');
      },
    });
  }

  toggleForcePasswordChange(): void {
    const u = this.user();
    if (!u || !this.canManageStatus() || !this.canLockOrUnlockOrChangePassword() || this.isUpdatingSecurity()) {
      return;
    }
    const nextValue = !u.forcePasswordChange;
    this.isUpdatingSecurity.set(true);
    this.userService.forcePasswordChange(u.id, nextValue).subscribe({
      next: () => {
        this.isUpdatingSecurity.set(false);
        this.toast.success(
          nextValue
            ? 'Changement de mot de passe exigé au prochain login.'
            : 'Exigence de changement de mot de passe levée.'
        );
        this.loadUser(u.id);
      },
      error: (err: unknown) => {
        this.isUpdatingSecurity.set(false);
        this.toast.fromApiError(err, 'Erreur lors de la mise à jour de la politique mot de passe.');
      },
    });
  }

  canLockOrUnlockOrChangePassword(): boolean {
    const u = this.user();
    if (!this.currentUser || !u) {
      return false;
    }
    if (u.id === this.currentUser.id) {
      return false;
    }
    if (u.roles.includes('SUPER_ADMIN')) {
      return false;
    }
    if (this.sessionService.isSuperAdmin()) {
      return true;
    }
    const targetIsAdmin = u.roles.includes('ADMIN');
    const currentUserIsAdminOnly =
      this.sessionService.isAdmin() && !this.sessionService.isSuperAdmin();
    return !(targetIsAdmin && currentUserIsAdminOnly);
  }

  canChangePassword(): boolean {
    const u = this.user();
    return !!this.currentUser && !!u && u.id === this.currentUser.id;
  }

  initPasswordForm(): void {
    this.passwordForm = this.fb.group(
      {
        oldPassword: ['', [Validators.required]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: passwordMatchValidator('password', 'confirmPassword') }
    );

    this.passwordForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  getPasswordFieldError(
    field: 'oldPassword' | 'password' | 'confirmPassword',
    label: string
  ): string | null {
    const ctrl = this.passwordForm?.get(field);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  openPasswordModal(): void {
    this.passwordForm.reset();
    this.showPasswordModal.set(true);
  }

  closePasswordModal(): void {
    if (this.passwordLoading()) return;
    this.showPasswordModal.set(false);
  }

  submitPasswordChange(): void {
    const u = this.user();
    this.formErrorService.clearServerErrors(this.passwordForm);
    if (this.passwordForm.invalid || !u) {
      this.passwordForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toast.validationWarning();
      return;
    }

    this.passwordLoading.set(true);
    const changedPassword = {
      password: this.passwordForm.get('password')?.value,
      confirmPassword: this.passwordForm.get('confirmPassword')?.value,
      oldPassword: this.passwordForm.get('oldPassword')?.value,
    };

    this.userService.changePassword(u.id, changedPassword).subscribe({
      next: () => {
        this.passwordLoading.set(false);
        this.closePasswordModal();
        this.toast.success('Mot de passe mis à jour avec succès.');
      },
      error: (err: unknown) => {
        this.passwordLoading.set(false);
        this.formErrorService.handleServerErrors(err, this.passwordForm, {
          fallbackMessage: 'Erreur lors du changement de mot de passe.',
          fieldAliases: { newPassword: 'password' },
        });
        this.cdr.markForCheck();
      },
    });
  }

  openDeleteModal(): void {
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.showDeleteModal.set(false);
  }

  confirmDelete(): void {
    const u = this.user();
    if (!u) return;

    this.isDeleting.set(true);
    this.userService.deleteUser(u.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.toast.success('Utilisateur supprimé avec succès.');
        this.closeDeleteModal();
        this.router.navigate(['/users']);
      },
      error: (err: unknown) => {
        this.isDeleting.set(false);
        this.toast.fromApiError(err, "Erreur lors de la suppression de l'utilisateur.");
        this.closeDeleteModal();
      },
    });
  }

  formatLoginTime(loginTimeArray: number[] | undefined): string {
    if (!loginTimeArray || loginTimeArray.length < 5) {
      return '--';
    }
    const year = loginTimeArray[0];
    const month = loginTimeArray[1] - 1;
    const day = loginTimeArray[2];
    const hour = loginTimeArray[3];
    const minute = loginTimeArray[4];
    const second = loginTimeArray[5] || 0;

    const date = new Date(year, month, day, hour, minute, second);
    return this.datePipe.transform(date, 'dd/MM/yyyy HH:mm:ss') || '--';
  }

  simplifyUserAgent(uaString: string | undefined): string {
    if (!uaString) {
      return '--';
    }

    const parser = new UAParser(uaString);
    const result = parser.getResult();

    let browserInfo = 'Unknown Browser';
    if (result.browser.name) {
      browserInfo = `${result.browser.name}`;
      if (result.browser.version) {
        browserInfo += ` ${result.browser.version}`;
      }
    }

    let osInfo = 'Unknown OS';
    if (result.os.name) {
      osInfo = `${result.os.name}`;
      if (result.os.version) {
        osInfo += ` ${result.os.version}`;
      }
    }

    if (browserInfo === 'Unknown Browser' && osInfo === 'Unknown OS') {
      return uaString;
    } else if (browserInfo === 'Unknown Browser') {
      return osInfo;
    } else if (osInfo === 'Unknown OS') {
      return browserInfo;
    }
    return `${browserInfo} on ${osInfo}`;
  }

  getRoleLabel(role: string): string {
    return getRoleLabel(role);
  }

  getRoleDescription(role: string): string {
    return getRoleDescription(role);
  }

  getRoleVariant(role: string): UiBadgeVariant {
    return getRoleBadgeVariant(role);
  }

  formatScopeLabel(scope?: SectionScope | null): string {
    return getSectionScopeLabel(scope);
  }

  getScopeVariant(scope?: SectionScope | null): UiBadgeVariant {
    return getSectionScopeBadgeVariant(scope);
  }

  canEditOverrides(u: UserResponseDto): boolean {
    return (
      this.canManageUserPermissions() &&
      !this.isSelfProfile() &&
      !u.roles.includes('SUPER_ADMIN')
    );
  }

  canTogglePermissionOverride(perm: PermissionDto): boolean {
    return (
      this.sessionService.isSuperAdmin() ||
      (!perm.superAdminOnly && this.sessionService.hasPermission(perm.code))
    );
  }

  getOverrideEffect(code: string): PermissionOverrideEffect | null {
    return this.overrideDraft()[code] ?? null;
  }

  setOverrideEffect(code: string, effect: PermissionOverrideEffect | null): void {
    const next = { ...this.overrideDraft() };
    if (effect === null) {
      delete next[code];
    } else {
      next[code] = effect;
    }
    this.overrideDraft.set(next);
  }

  resetOverrideDraft(): void {
    const u = this.user();
    if (u) {
      this.syncOverrideDraft(u);
    }
  }

  resetPermissionFilters(): void {
    this.permissionSearch.set('');
    this.selectedPermissionModule.set('ALL');
  }

  isInheritedPermission(u: UserResponseDto, code: string): boolean {
    return u.roles.includes('SUPER_ADMIN') || (u.inheritedPermissions ?? u.permissions ?? []).includes(code);
  }

  getEffectiveStatus(
    u: UserResponseDto,
    code: string
  ): 'GRANTED' | 'DENIED' | 'INHERITED' | 'NONE' {
    if (u.roles.includes('SUPER_ADMIN')) {
      return 'INHERITED';
    }
    const override = this.overrideDraft()[code];
    if (override === 'GRANT') {
      return 'GRANTED';
    }
    if (override === 'DENY') {
      return 'DENIED';
    }
    return this.isInheritedPermission(u, code) ? 'INHERITED' : 'NONE';
  }

  savePermissionOverrides(): void {
    const u = this.user();
    if (!u || this.isSavingOverrides()) return;

    const overrides: UserPermissionOverrideDto[] = Object.entries(this.overrideDraft())
      .map(([permissionCode, effect]) => ({ permissionCode, effect }))
      .sort((a, b) => a.permissionCode.localeCompare(b.permissionCode));

    this.isSavingOverrides.set(true);
    this.userService.updatePermissionOverrides(u.id, overrides).subscribe({
      next: (response) => {
        this.user.set(response.data);
        this.syncOverrideDraft(response.data);
        this.isSavingOverrides.set(false);
        this.toast.success('Permissions individuelles enregistrées avec succès.');
      },
      error: (err: unknown) => {
        this.isSavingOverrides.set(false);
        this.toast.fromApiError(err, 'Erreur lors de la mise à jour des permissions individuelles.');
      },
    });
  }

  redirectToMemberDetail(memberId: string): void {
    this.router.navigate(['/members/details', memberId]);
  }

  onRoleModify(userId: string): void {
    this.router.navigate(['/users/add', userId]);
  }
}
