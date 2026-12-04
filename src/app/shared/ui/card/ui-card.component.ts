import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

export type UiCardPadding = 'none' | 'sm' | 'md' | 'lg';
export type UiCardVariant = 'default' | 'highlight' | 'subtle';

const PADDING_MAP: Record<UiCardPadding, string> = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-3.5 md:p-5',
  lg: 'p-4 md:p-6',
};

@Component({
  selector: 'app-ui-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="cardClasses()">
      <ng-content />
    </div>
  `,
})
export class UiCardComponent {
  readonly padding = input<UiCardPadding>('md');
  readonly variant = input<UiCardVariant>('default');
  readonly interactive = input<boolean>(false);
  readonly fullHeight = input<boolean>(false);

  protected readonly cardClasses = computed(() => {
    const base = 'rounded-lg border transition-all duration-150';
    const pad = PADDING_MAP[this.padding()];

    let surface = 'bg-surface border-line text-ink shadow-ds-sm';
    if (this.variant() === 'highlight') {
      surface =
        'bg-gradient-to-br from-teal-900 to-teal-800 border-teal-700/60 text-white shadow-ds-md';
    } else if (this.variant() === 'subtle') {
      surface = 'bg-subtle border-line text-ink';
    }

    const hover = this.interactive()
      ? 'cursor-pointer hover:border-teal-300 dark:hover:border-teal-400/50 hover:shadow-ds-md active:scale-[0.995]'
      : '';
    const height = this.fullHeight() ? 'h-full' : '';

    return `${base} ${pad} ${surface} ${hover} ${height}`.trim();
  });
}
