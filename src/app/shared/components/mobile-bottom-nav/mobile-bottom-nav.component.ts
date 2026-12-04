import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {
  LucideAward,
  LucideGitBranch,
  LucideHome,
  LucideMenu,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import {SessionService} from '../../../core/services/session.service';
import {getPrimaryBottomNavItems} from '../../services/navigation-items';
import {SidebarService} from '../../services/sidebar.service';

@Component({
  selector: 'app-mobile-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'lg:hidden',
  },
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideHome,
    LucideUsers,
    LucideUserPlus,
    LucideAward,
    LucideGitBranch,
    LucideMenu,
  ],
  template: `
    <nav
      aria-label="Navigation mobile et tablette"
      class="fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line shadow-ds-lg px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))]"
    >
      <ul
        class="grid items-center gap-1 max-w-2xl mx-auto list-none m-0 p-0"
        [style.grid-template-columns]="'repeat(' + (navItems().length + 1) + ', minmax(0, 1fr))'"
      >
        @for (item of navItems(); track item.id) {
          <li>
            <a
              [routerLink]="item.route"
              routerLinkActive="!text-brand !bg-brand-soft"
              ariaCurrentWhenActive="page"
              [attr.aria-label]="item.label"
              [title]="item.label"
              class="flex flex-col items-center justify-center gap-1 min-h-[48px] px-1 rounded-md text-[10.5px] sm:text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
            >
              @switch (item.id) {
                @case ('home') {
                  <svg lucideHome [size]="20" [strokeWidth]="2" />
                }
                @case ('members') {
                  <svg lucideUsers [size]="20" [strokeWidth]="2" />
                }
                @case ('enroll') {
                  <svg lucideUserPlus [size]="20" [strokeWidth]="2" />
                }
                @case ('mandates') {
                  <svg lucideAward [size]="20" [strokeWidth]="2" />
                }
                @case ('organisation') {
                  <svg lucideGitBranch [size]="20" [strokeWidth]="2" />
                }
              }
              <span class="truncate max-w-full">{{ item.compactLabel }}</span>
            </a>
          </li>
        }

        <li>
          <button
            type="button"
            (click)="openDrawer()"
            class="w-full flex flex-col items-center justify-center gap-1 min-h-[48px] px-1 rounded-md text-[10.5px] sm:text-[11px] font-semibold text-ink-muted bg-transparent border-0 cursor-pointer transition-colors hover:text-ink active:scale-95"
            aria-label="Ouvrir le menu complet"
            title="Administration, profil et déconnexion"
          >
            <svg lucideMenu [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full">Plus</span>
          </button>
        </li>
      </ul>
    </nav>
  `,
})
export class MobileBottomNavComponent {
  private readonly sidebarService = inject(SidebarService);
  private readonly sessionService = inject(SessionService);

  readonly navItems = computed(() => {
    this.sessionService.currentUser();
    return getPrimaryBottomNavItems(this.sessionService);
  });

  openDrawer(): void {
    this.sidebarService.openMobile();
  }
}
