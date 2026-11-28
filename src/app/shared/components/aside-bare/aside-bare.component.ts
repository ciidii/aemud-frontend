import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SectionScope } from '../../../core/models/user.model';
import { SectionScopeMeta, SessionService } from '../../../core/services/session.service';
import { AuthHttpService } from '../../../features/auth/services/auth-http.service';
import { SidebarService } from '../../services/sidebar.service';

@Component({
  selector: 'app-aside-bare',
  templateUrl: './aside-bare.component.html',
  styleUrls: ['./aside-bare.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLinkActive, RouterLink, AsyncPipe],
})
export class AsideBareComponent {
  protected readonly sideBareService = inject(SidebarService);
  private readonly authService = inject(AuthHttpService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  readonly isOpen$ = this.sideBareService.isOpen$;
  readonly isMobileOpen$ = this.sideBareService.isMobileOpen$;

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
      this.router.navigate(['/users/details', user.id]);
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
