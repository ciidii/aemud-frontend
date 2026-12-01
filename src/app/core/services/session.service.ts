import {computed, inject, Injectable, signal} from '@angular/core';
import {Router} from '@angular/router';
import {BehaviorSubject} from 'rxjs';
import {AemudSection, Role, SectionScope, UserModel} from '../models/user.model';

export interface SectionScopeMeta {
  scope: SectionScope;
  label: string;
  shortLabel: string;
  spaceTitle: string;
  icon: string;
}

const SCOPE_META_MAP: Record<SectionScope, SectionScopeMeta> = {
  GLOBAL: {
    scope: 'GLOBAL',
    label: 'Vue Globale',
    shortLabel: 'Global',
    spaceTitle: 'Direction Centrale · Global',
    icon: 'globe',
  },
  FEMININE: {
    scope: 'FEMININE',
    label: 'Section Féminine',
    shortLabel: 'Féminine',
    spaceTitle: 'Amirate Féminine',
    icon: 'shield-check',
  },
  MASCULINE: {
    scope: 'MASCULINE',
    label: 'Section Masculine',
    shortLabel: 'Masculine',
    spaceTitle: 'Section Masculine',
    icon: 'shield-check',
  },
};

const ROLE_PRIORITY: { role: string; label: string }[] = [
  { role: Role.SUPER_ADMIN, label: 'Super Admin' },
  { role: Role.SECRETAIRE_GENERAL, label: 'Secrétaire Général' },
  { role: Role.ADMIN, label: 'Administrateur' },
  { role: Role.RESPONSABLE_STRUCTURE, label: 'Responsable de structure' },
  { role: Role.OPERATEUR_SAISIE, label: 'Opérateur de saisie' },
  { role: Role.GUEST, label: 'Invité' },
  { role: Role.USER, label: 'Membre' },
];

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  private readonly USER_KEY = 'user';
  private readonly router = inject(Router);

  private readonly currentUserSignal = signal<UserModel | null>(this.readStoredUser());
  readonly currentUser = this.currentUserSignal.asReadonly();

  private readonly isLoggedInSubject = new BehaviorSubject<boolean>(this.hasUser());
  public isLoggedIn$ = this.isLoggedInSubject.asObservable();

  readonly sectionScope = computed<SectionScope>(() => {
    const user = this.currentUserSignal();
    if (user?.roles?.includes(Role.SUPER_ADMIN)) {
      return 'GLOBAL';
    }
    return user?.sectionScope ?? 'MASCULINE';
  });

  readonly scopeMeta = computed<SectionScopeMeta>(() => SCOPE_META_MAP[this.sectionScope()]);

  getCurrentUser(): UserModel | null {
    const stored = this.readStoredUser();
    const current = this.currentUserSignal();
    if (
      stored?.id !== current?.id ||
      stored?.sectionScope !== current?.sectionScope ||
      (stored?.permissions?.length ?? -1) !== (current?.permissions?.length ?? -1)
    ) {
      this.currentUserSignal.set(stored);
    }
    return stored;
  }

  getRoles(): string[] {
    const user = this.getCurrentUser();
    return user ? (user.roles as string[]) : [];
  }

  getPermissions(): string[] {
    const user = this.getCurrentUser();
    return user?.permissions ?? [];
  }

  hasAnyRole(requiredRoles: readonly string[]): boolean {
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const roles = this.getRoles();
    return requiredRoles.some(role => roles.includes(role));
  }

  hasPermission(permission: string): boolean {
    if (!permission) return true;
    if (this.isSuperAdmin()) return true;
    const user = this.getCurrentUser();
    if (!user) return false;
    if (Array.isArray(user.permissions)) {
      return user.permissions.includes(permission);
    }
    return this.fallbackRoleCheck([permission]);
  }

  hasAnyPermission(requiredPermissions: readonly string[]): boolean {
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }
    if (this.isSuperAdmin()) return true;
    const user = this.getCurrentUser();
    if (!user) return false;
    if (Array.isArray(user.permissions)) {
      return requiredPermissions.some(p => user.permissions!.includes(p));
    }
    return this.fallbackRoleCheck(requiredPermissions);
  }

  hasAllPermissions(requiredPermissions: readonly string[]): boolean {
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }
    if (this.isSuperAdmin()) return true;
    const user = this.getCurrentUser();
    if (!user) return false;
    if (Array.isArray(user.permissions)) {
      return requiredPermissions.every(p => user.permissions!.includes(p));
    }
    return this.fallbackRoleCheck(requiredPermissions);
  }

  isSuperAdmin(): boolean {
    return this.getRoles().includes(Role.SUPER_ADMIN);
  }

  isAdmin(): boolean {
    const roles = this.getRoles();
    return roles.includes(Role.ADMIN) || roles.includes(Role.SUPER_ADMIN);
  }

  canAccessMembers(): boolean {
    return this.hasAnyPermission(['MEMBER_READ']);
  }

  canCreateMember(): boolean {
    return this.hasPermission('MEMBER_CREATE');
  }

  canUpdateMember(): boolean {
    return this.hasPermission('MEMBER_UPDATE');
  }

  canDeleteMember(): boolean {
    return this.hasPermission('MEMBER_DELETE');
  }

  canExportMembers(): boolean {
    return this.hasPermission('MEMBER_EXPORT');
  }

  canPayRegistrationFee(): boolean {
    return this.hasPermission('REGISTRATION_PAY_FEE');
  }

  canAccessMandates(): boolean {
    return this.hasAnyPermission(['MANDAT_READ', 'MANDAT_MANAGE', 'PHASE_READ', 'PHASE_MANAGE', 'CAMPAIGN_MANAGE']);
  }

  canManageMandates(): boolean {
    return this.hasPermission('MANDAT_MANAGE') && this.isGlobalScope();
  }

  canManagePhases(): boolean {
    return this.hasPermission('PHASE_MANAGE') && this.isGlobalScope();
  }

  canManageMandateLifecycle(): boolean {
    return this.hasPermission('CAMPAIGN_MANAGE') && this.isGlobalScope();
  }

  canAccessOrganisation(): boolean {
    return this.hasAnyPermission(['ORGANISATION_READ', 'CLUB_MANAGE', 'COMMISSION_MANAGE']);
  }

  canManageClubs(): boolean {
    return this.hasPermission('CLUB_MANAGE');
  }

  canManageCommissions(): boolean {
    return this.hasPermission('COMMISSION_MANAGE');
  }

  canManageUsers(): boolean {
    return this.hasAnyPermission(['USER_READ', 'USER_CREATE']);
  }

  canCreateUser(): boolean {
    return this.hasPermission('USER_CREATE');
  }

  canManageUserPermissions(): boolean {
    return this.hasPermission('USER_PERMISSION_MANAGE');
  }

  canManageRoles(): boolean {
    return this.hasAnyPermission(['ROLE_READ', 'ROLE_MANAGE']);
  }

  canEditRoles(): boolean {
    return this.hasPermission('ROLE_MANAGE');
  }

  canAccessConfigurations(): boolean {
    return this.hasAnyPermission([
      'BOURSE_READ',
      'BOURSE_MANAGE',
      'FORM_SCHEMA_UPDATE',
      'FORM_SCHEMA_RESET',
      'SETTINGS_READ',
      'SETTINGS_UPDATE',
    ]);
  }

  getDefaultLandingRoute(): string {
    if (
      this.canAccessMembers() ||
      this.canAccessMandates() ||
      this.canAccessOrganisation() ||
      this.canManageUsers() ||
      this.canManageRoles() ||
      this.canAccessConfigurations()
    ) {
      return '/accueil';
    }
    return '/profile';
  }

  getSectionScope(): SectionScope {
    if (this.isSuperAdmin()) {
      return 'GLOBAL';
    }
    const user = this.getCurrentUser();
    return user?.sectionScope ?? 'MASCULINE';
  }

  isGlobalScope(): boolean {
    return this.getSectionScope() === 'GLOBAL';
  }

  getRestrictedSection(): AemudSection | null {
    const scope = this.getSectionScope();
    return scope === 'GLOBAL' ? null : scope;
  }

  getSectionLabel(scope?: SectionScope | AemudSection | null): string {
    return this.getScopeMeta(scope).label;
  }

  getScopeMeta(scope?: SectionScope | AemudSection | null): SectionScopeMeta {
    const target = scope ?? this.getSectionScope();
    return SCOPE_META_MAP[target] ?? SCOPE_META_MAP.MASCULINE;
  }

  getRoleLabel(roles?: readonly string[] | null): string {
    const list = roles ?? this.getRoles();
    if (!list || list.length === 0) {
      return 'Utilisateur';
    }
    const match = ROLE_PRIORITY.find(entry => list.includes(entry.role));
    return match?.label ?? list[0];
  }

  create(user: UserModel): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
    this.isLoggedInSubject.next(true);
  }

  clearSession(): void {
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSignal.set(null);
    this.isLoggedInSubject.next(false);
    this.router.navigateByUrl('auth/login');
  }

  private fallbackRoleCheck(permissions: readonly string[]): boolean {
    if (this.isAdmin()) return true;
    const roles = this.getRoles();
    if (roles.includes(Role.SECRETAIRE_GENERAL)) {
      return permissions.some(
        p => p.startsWith('MEMBER_') || p.startsWith('REGISTRATION_') || p === 'CAMPAIGN_MANAGE' || p === 'COMMISSION_MANAGE' || p === 'ORGANISATION_READ' || p === 'MANDAT_READ' || p === 'PHASE_READ'
      );
    }
    return false;
  }

  private readStoredUser(): UserModel | null {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserModel;
    } catch {
      return null;
    }
  }

  private hasUser(): boolean {
    return !!localStorage.getItem(this.USER_KEY);
  }
}
