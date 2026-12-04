import {ChangeDetectionStrategy, Component, computed, forwardRef, inject, input, output} from '@angular/core';

export type UiListVariant = 'divided' | 'spaced';

/**
 * Clean lightweight vertical list container for short referentials,
 * contacts, settings rows, or secondary collections that do not need a full data table.
 */
@Component({
  selector: 'app-ui-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="list" [class]="containerClasses()">
      <ng-content />
    </div>
  `,
})
export class UiListComponent {
  readonly variant = input<UiListVariant>('divided');
  readonly bordered = input<boolean>(true);

  protected readonly containerClasses = computed(() => {
    if (this.variant() === 'spaced') {
      return '@container flex flex-col gap-2';
    }
    const base = '@container flex flex-col divide-y divide-line';
    return this.bordered()
      ? `${base} rounded-lg border border-line bg-surface overflow-hidden`
      : base;
  });
}

/**
 * Single structured item inside `<app-ui-list>`.
 */
@Component({
  selector: 'app-ui-list-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="listitem" [class]="rowClasses()">
      <div class="shrink-0 empty:hidden">
        <ng-content select="[row-leading]" />
      </div>

      @if (interactive()) {
        <button
          type="button"
          (click)="rowClick.emit()"
          class="flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <div class="font-display font-semibold text-sm text-ink truncate">{{ title() }}</div>
          @if (subtitle()) {
            <div [class]="subtitleClasses()">{{ subtitle() }}</div>
          }
        </button>
      } @else {
        <div class="flex-1 min-w-0">
          <div class="font-display font-semibold text-sm text-ink truncate">{{ title() }}</div>
          @if (subtitle()) {
            <div [class]="subtitleClasses()">{{ subtitle() }}</div>
          }
        </div>
      }

      <div class="flex flex-wrap items-center gap-2 shrink-0 empty:hidden">
        <ng-content select="[row-meta]" />
      </div>

      <div class="flex items-center gap-1 shrink-0 empty:hidden">
        <ng-content select="[row-actions]" />
      </div>
    </div>
  `,
})
export class UiListRowComponent {
  private readonly parent = inject(forwardRef(() => UiListComponent), { optional: true });

  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly interactive = input<boolean>(false);
  readonly wrapSubtitle = input<boolean>(false);

  readonly rowClick = output<void>();

  protected readonly subtitleClasses = computed(() =>
    this.wrapSubtitle()
      ? 'text-xs text-ink-muted mt-0.5 break-words whitespace-normal'
      : 'text-xs text-ink-muted mt-0.5 line-clamp-2 sm:line-clamp-none sm:truncate'
  );

  protected readonly rowClasses = computed(() => {
    const isSpaced = this.parent?.variant() === 'spaced';
    const isBorderlessDivided = this.parent?.variant() === 'divided' && !this.parent?.bordered();
    const hover = this.interactive() ? 'hover:bg-subtle/60 transition-colors' : '';

    if (isSpaced) {
      return `flex flex-wrap @sm:flex-nowrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 ${hover}`;
    }
    if (isBorderlessDivided) {
      return `flex flex-wrap @sm:flex-nowrap items-center justify-between gap-3 py-3 ${hover}`;
    }
    return `flex flex-wrap @sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 ${hover}`;
  });
}
