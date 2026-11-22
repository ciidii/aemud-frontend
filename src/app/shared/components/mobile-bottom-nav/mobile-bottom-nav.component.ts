import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideBell,
  LucideLayoutDashboard,
  LucideMenu,
  LucideUsers,
  LucideWallet,
} from '@lucide/angular';
import { SidebarService } from '../../services/sidebar.service';

@Component({
  selector: 'app-mobile-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'min-[992px]:hidden',
  },
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideLayoutDashboard,
    LucideUsers,
    LucideWallet,
    LucideBell,
    LucideMenu,
  ],
  template: `
    <nav
      aria-label="Navigation mobile rapide"
      class="fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line shadow-ds-lg px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))]"
    >
      <ul class="grid grid-cols-5 items-center gap-1 list-none m-0 p-0">
        <li>
          <a
            routerLink="/members/list-contribution"
            routerLinkActive="text-brand bg-brand-soft"
            class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
          >
            <svg lucideLayoutDashboard [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Accueil</span>
          </a>
        </li>

        <li>
          <a
            routerLink="/members/list-members"
            routerLinkActive="text-brand bg-brand-soft"
            class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
          >
            <svg lucideUsers [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Membres</span>
          </a>
        </li>

        <li>
          <a
            routerLink="/contributions"
            [routerLinkActiveOptions]="{ exact: true }"
            routerLinkActive="text-brand bg-brand-soft"
            class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
          >
            <svg lucideWallet [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Finances</span>
          </a>
        </li>

        <li>
          <a
            routerLink="/notifications/dashboard"
            routerLinkActive="text-brand bg-brand-soft"
            class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
          >
            <svg lucideBell [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Notifs</span>
          </a>
        </li>

        <li>
          <button
            type="button"
            (click)="openDrawer()"
            class="w-full flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted bg-transparent border-0 cursor-pointer transition-colors hover:text-ink active:scale-95"
            aria-label="Ouvrir le menu complet"
          >
            <svg lucideMenu [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Plus</span>
          </button>
        </li>
      </ul>
    </nav>
  `,
})
export class MobileBottomNavComponent {
  private readonly sidebarService = inject(SidebarService);

  openDrawer(): void {
    this.sidebarService.openMobile();
  }
}
