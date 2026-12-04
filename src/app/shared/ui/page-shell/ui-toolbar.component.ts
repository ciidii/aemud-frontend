import {ChangeDetectionStrategy, Component} from '@angular/core';

/**
 * Unified filter and search toolbar container for list and journal pages.
 */
@Component({
  selector: 'app-ui-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Recherche et filtres"
      class="@container rounded-lg border border-line bg-surface p-3 shadow-ds-sm flex flex-col gap-3 @lg:flex-row @lg:items-center @lg:justify-between"
    >
      <div class="flex flex-col gap-2.5 @md:flex-row @md:items-center flex-1 min-w-0">
        <div class="w-full @md:max-w-[340px] shrink-0 empty:hidden">
          <ng-content select="[search]" />
        </div>
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 empty:hidden">
          <ng-content select="[filters]" />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2 w-full @lg:w-auto @lg:ml-auto shrink-0 empty:hidden">
        <ng-content select="[toolbar-actions]" />
      </div>
    </section>
  `,
})
export class UiToolbarComponent {}
