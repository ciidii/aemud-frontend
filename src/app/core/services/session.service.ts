import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AemudSection, Role, SectionScope, UserModel } from '../models/user.model';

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
    icon: 'bi-globe2',
  },
  FEMININE: {
    scope: 'FEMININE',
    label: 'Section Féminine',
    shortLabel: 'Féminine',
    spaceTitle: 'Amirate Féminine',
    icon: 'bi-shield-check',
  },
  MASCULINE: {
    scope: 'MASCULINE',
    label: 'Section Masculine',
    shortLabel: 'Masculine',
    spaceTitle: 'Section Masculine',
    icon: 'bi-shield-check',
  },
};

const ROLE_PRIORITY: { role: string; label: string }[] = [
  { role: Role.SUPER_ADMIN, label: 'Super Admin' },
  { role: Role.SECRETAIRE_GENERAL, label: 'Secrétaire Général' },
  { role: Role.ADMIN, label: 'Administrateur' },
  { role: Role.USER, label: 'Membre' },
  { role: Role.GUEST, label: 'Invité' },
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
    if (stored?.id !== this.currentUserSignal()?.id || stored?.sectionScope !== this.currentUserSignal()?.sectionScope) {
      this.currentUserSignal.set(stored);
    }
    return stored;
  }

  getRoles(): string[] {
    const user = this.getCurrentUser();
    return user ? user.roles : [];
  }

  hasAnyRole(requiredRoles: readonly string[]): boolean {
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const roles = this.getRoles();
    return requiredRoles.some(role => roles.includes(role));
  }

  isSuperAdmin(): boolean {
    return this.getRoles().includes('SUPER_ADMIN');
  }

  isAdmin(): boolean {
    const roles = this.getRoles();
    return roles.includes('ADMIN') || roles.includes('SUPER_ADMIN');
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
    return match?.label ?? 'Utilisateur';
  }

  /**
   * Creates a new session by storing the user object.
   *
   * @param user The user object to store.
   */
  create(user: UserModel): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSignal.set(user);
    this.isLoggedInSubject.next(true);
  }

  /**
   * Clears the current session.
   */
  clearSession(): void {
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSignal.set(null);
    this.isLoggedInSubject.next(false);
    this.router.navigateByUrl('auth/login');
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
