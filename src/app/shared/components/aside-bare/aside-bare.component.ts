import {AsyncPipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {Router, RouterLink, RouterLinkActive} from '@angular/router';
import {
  LucideAward,
  LucideGitBranch,
  LucideHome,
  LucideLogOut,
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
  LucideShield,
  LucideSlidersHorizontal,
  LucideUserPlus,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import {SectionScope} from '../../../core/models/user.model';
import {SectionScopeMeta, SessionService} from '../../../core/services/session.service';
import {AuthHttpService} from '../../../features/auth/services/auth-http.service';
import {SidebarService} from '../../services/sidebar.service';

@Component({
  selector: 'app-aside-bare',
  templateUrl: './aside-bare.component.html',
  styleUrls: ['./aside-bare.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLinkActive,
    RouterLink,
    AsyncPipe,
    LucidePanelLeftClose,
    LucidePanelLeftOpen,
    LucideX,
    LucideHome,
    LucideUsers,
    LucideUserPlus,
    LucideAward,
    LucideGitBranch,
    LucideShield,
    LucideSlidersHorizontal,
    LucideLogOut,
  ],
})
export class AsideBareComponent {
  protected readonly sideBareService = inject(SidebarService);
  private readonly authService = inject(AuthHttpService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  readonly isOpen$ = this.sideBareService.isOpen$;
  readonly isMobileOpen$ = this.sideBareService.isMobileOpen$;

  readonly canAccessMembers = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessMembers();
  });
  readonly canCreateMember = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canCreateMember();
  });
  readonly canAccessMandates = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessMandates();
  });
  readonly canAccessOrganisation = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessOrganisation();
  });
  readonly canManageUsers = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageUsers();
  });
  readonly canManageRoles = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageRoles();
  });
  readonly canAccessIam = computed(() => this.canManageUsers() || this.canManageRoles());
  readonly canAccessConfigurations = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessConfigurations();
  });
  readonly showAdminGroup = computed(
    () => this.canAccessIam() || this.canAccessConfigurations()
  );
  readonly defaultLandingRoute = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.getDefaultLandingRoute();
  });

  toggleCollapse(): void {
    this.sideBareService.toggleCollapse();
  }

  closeMobile(): void {
    this.sideBareService.closeMobile();
  }

  onNavItemClick(): void {
    this.sideBareService.closeOnNavigate();
  }

  get currentUser() {
    return this.sessionService.currentUser() ?? this.sessionService.getCurrentUser();
  }

  get sectionScope(): SectionScope {
    return this.sessionService.sectionScope();
  }

  get scopeMeta(): SectionScopeMeta {
    return this.sessionService.scopeMeta();
  }

  get userInitials(): string {
    const user = this.currentUser;
    if (!user || !user.username) return 'AE';
    return user.username.substring(0, 2).toUpperCase();
  }

  get userName(): string {
    return this.currentUser?.username || 'Utilisateur';
  }

  get userRoleLabel(): string {
    return this.sessionService.getRoleLabel(this.currentUser?.roles);
  }

  viewMyProfile(): void {
    const user = this.currentUser;
    if (user?.id) {
      this.onNavItemClick();
      this.router.navigate(['/profile']);
    }
  }

  logout(): void {
    this.sideBareService.closeMobile();
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/auth/login']),
      error: () => this.router.navigate(['/auth/login']),
    });
  }
}
