import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {LucideAward, LucideHome, LucideMenu, LucideUserPlus, LucideUsers,} from '@lucide/angular';
import {SessionService} from '../../../core/services/session.service';
import {SidebarService} from '../../services/sidebar.service';

@Component({
  selector: 'app-mobile-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'min-[992px]:hidden',
  },
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideHome,
    LucideUsers,
    LucideUserPlus,
    LucideAward,
    LucideMenu,
  ],
  template: `
    <nav
      aria-label="Navigation mobile rapide"
      class="fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line shadow-ds-lg px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))]"
    >
      <ul
        class="grid items-center gap-1 list-none m-0 p-0"
        [style.grid-template-columns]="'repeat(' + navItemCount() + ', minmax(0, 1fr))'"
      >
        <li>
          <a
            routerLink="/accueil"
            routerLinkActive="text-brand bg-brand-soft"
            class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
          >
            <svg lucideHome [size]="20" [strokeWidth]="2" />
            <span class="truncate max-w-full px-1">Accueil</span>
          </a>
        </li>

        @if (canAccessMembers()) {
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
        }

        @if (canCreateMember()) {
          <li>
            <a
              routerLink="/members/register-form"
              routerLinkActive="text-brand bg-brand-soft"
              class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
            >
              <svg lucideUserPlus [size]="20" [strokeWidth]="2" />
              <span class="truncate max-w-full px-1">Enrôler</span>
            </a>
          </li>
        }

        @if (canAccessMandates()) {
          <li>
            <a
              routerLink="/mandats"
              routerLinkActive="text-brand bg-brand-soft"
              class="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-[11px] font-semibold text-ink-muted no-underline transition-colors hover:text-ink"
            >
              <svg lucideAward [size]="20" [strokeWidth]="2" />
              <span class="truncate max-w-full px-1">Mandats</span>
            </a>
          </li>
        }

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
  private readonly sessionService = inject(SessionService);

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

  readonly navItemCount = computed(() => {
    let count = 2; // Accueil + bouton Plus
    if (this.canAccessMembers()) count++;
    if (this.canCreateMember()) count++;
    if (this.canAccessMandates()) count++;
    return count;
  });

  openDrawer(): void {
    this.sidebarService.openMobile();
  }
}
