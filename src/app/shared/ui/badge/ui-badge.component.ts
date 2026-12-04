import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

export type UiBadgeVariant =
  | 'neutral'
  | 'brand'
  | 'gold'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export type UiBadgeSize = 'sm' | 'md';

const VARIANT_CLASSES: Record<UiBadgeVariant, string> = {
  neutral: 'bg-subtle text-ink-muted border-line',
  brand: 'bg-brand-soft text-teal-800 border-teal-200 dark:text-teal-300 dark:border-teal-700/40',
  gold: 'bg-gold-50 text-gold-900 border-gold-300/60 dark:bg-gold-500/15 dark:text-gold-300 dark:border-gold-500/30',
  success: 'bg-success-50 text-success-700 border-success-500/25 dark:bg-success-500/15 dark:text-emerald-300',
  warning: 'bg-warning-50 text-warning-700 border-warning-500/25 dark:bg-warning-500/15 dark:text-amber-300',
  danger: 'bg-danger-50 text-danger-700 border-danger-500/25 dark:bg-danger-500/15 dark:text-red-300',
  info: 'bg-info-50 text-info-700 border-info-500/25 dark:bg-info-500/15 dark:text-sky-300',
};

const DOT_CLASSES: Record<UiBadgeVariant, string> = {
  neutral: 'bg-ink-subtle',
  brand: 'bg-teal-500',
  gold: 'bg-gold-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
  info: 'bg-info-500',
};

@Component({
  selector: 'app-ui-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="badgeClasses()">
      @if (dot()) {
        <span [class]="dotClasses()" aria-hidden="true"></span>
      }
      <ng-content />
    </span>
  `,
})
export class UiBadgeComponent {
  readonly variant = input<UiBadgeVariant>('neutral');
  readonly size = input<UiBadgeSize>('md');
  readonly dot = input<boolean>(false);

  protected readonly badgeClasses = computed(() => {
    const padding =
      this.size() === 'sm'
        ? 'px-1.5 py-[2px] text-[10px] gap-1 sm:px-2 sm:py-0.5 sm:text-[11px] sm:gap-1.5'
        : 'px-2 py-0.5 text-[11px] gap-1 sm:px-2.5 sm:py-1 sm:text-xs sm:gap-1.5';
    return `inline-flex items-center rounded-full border font-semibold leading-none whitespace-nowrap ${padding} ${VARIANT_CLASSES[this.variant()]}`;
  });

  protected readonly dotClasses = computed(() => {
    const dotSize = this.size() === 'sm' ? 'h-1 w-1 sm:h-1.5 sm:w-1.5' : 'h-1.5 w-1.5';
    return `inline-block ${dotSize} rounded-full shrink-0 ${DOT_CLASSES[this.variant()]}`;
  });
}
