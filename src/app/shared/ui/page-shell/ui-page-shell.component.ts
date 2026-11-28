import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiPageShellSize = 'narrow' | 'default' | 'wide';

const MAX_WIDTH_MAP: Record<UiPageShellSize, string> = {
  narrow: 'max-w-[920px]',
  default: 'max-w-[1360px]',
  wide: 'max-w-[1440px]',
};

/**
 * Standard outer shell shared by all internal feature pages.
 * Provides consistent max-width, vertical rhythm, and `@container` context.
 */
@Component({
  selector: 'app-ui-page-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="shellClasses()">
      <ng-content select="[page-header]" />

      <div class="empty:hidden">
        <ng-content select="[page-tabs]" />
      </div>

      <div class="empty:hidden">
        <ng-content select="[page-summary]" />
      </div>

      <div class="empty:hidden">
        <ng-content select="[page-toolbar]" />
      </div>

      <div class="flex flex-col gap-5">
        <ng-content />
      </div>

      <div class="empty:hidden">
        <ng-content select="[page-footer]" />
      </div>
    </div>
  `,
})
export class UiPageShellComponent {
  readonly size = input<UiPageShellSize>('default');

  protected readonly shellClasses = computed(
    () => `@container w-full mx-auto flex flex-col gap-5 @md:gap-6 ${MAX_WIDTH_MAP[this.size()]}`
  );
}
