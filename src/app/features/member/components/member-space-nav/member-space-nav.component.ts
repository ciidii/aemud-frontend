import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {LucideTrendingUp, LucideUsers} from '@lucide/angular';

/**
 * Navigation Niveau 1 (Vues de l'espace Membres) alignée sur `app-ui-tabs` (`underline`).
 */
@Component({
  selector: 'app-member-space-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, LucideUsers, LucideTrendingUp],
  template: `
    <nav
      aria-label="Vues de l'espace Membres"
      class="flex items-center gap-1 border-b border-line overflow-x-auto no-scrollbar"
    >
      <a
        routerLink="/members/list-members"
        routerLinkActive
        #dirRla="routerLinkActive"
        [attr.aria-current]="dirRla.isActive ? 'page' : null"
        class="inline-flex items-center gap-2 px-3.5 min-h-[44px] py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap no-underline transition-colors shrink-0"
        [class.border-brand]="dirRla.isActive"
        [class.text-brand]="dirRla.isActive"
        [class.font-semibold]="dirRla.isActive"
        [class.border-transparent]="!dirRla.isActive"
        [class.text-ink-muted]="!dirRla.isActive"
        [class.hover:text-ink]="!dirRla.isActive"
      >
        <svg lucideUsers [size]="15" />
        <span>Annuaire</span>
      </a>
      <a
        routerLink="/members/dashboard"
        routerLinkActive
        #statsRla="routerLinkActive"
        [attr.aria-current]="statsRla.isActive ? 'page' : null"
        class="inline-flex items-center gap-2 px-3.5 min-h-[44px] py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap no-underline transition-colors shrink-0"
        [class.border-brand]="statsRla.isActive"
        [class.text-brand]="statsRla.isActive"
        [class.font-semibold]="statsRla.isActive"
        [class.border-transparent]="!statsRla.isActive"
        [class.text-ink-muted]="!statsRla.isActive"
        [class.hover:text-ink]="!statsRla.isActive"
      >
        <svg lucideTrendingUp [size]="15" />
        <span>Statistiques</span>
      </a>
    </nav>
  `,
})
export class MemberSpaceNavComponent {}
