import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {UiBadgeComponent, UiBadgeVariant} from '../badge/ui-badge.component';

export type UiKpiVariant = 'default' | 'highlight';

@Component({
  selector: 'app-ui-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiBadgeComponent],
  template: `
    <article [class]="cardClasses()">
      <div class="flex items-start justify-between gap-3">
        <span [class]="labelClasses()">{{ label() }}</span>
        <div class="shrink-0 empty:hidden">
          <ng-content select="[kpi-icon]" />
        </div>
      </div>

      <div class="flex items-baseline gap-1.5 mt-2">
        <span [class]="valueClasses()">{{ value() }}</span>
        @if (unit()) {
          <span [class]="unitClasses()">{{ unit() }}</span>
        }
      </div>

      @if (subtext() || trend()) {
        <div class="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 sm:mt-3 sm:pt-2.5" [class]="footerBorderClass()">
          @if (subtext()) {
            <span [class]="subtextClasses()">{{ subtext() }}</span>
          }
          @if (trend()) {
            <app-ui-badge [variant]="trendBadgeVariant()" size="sm">
              {{ trend() }}
            </app-ui-badge>
          }
        </div>
      }
    </article>
  `,
})
export class UiKpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly unit = input<string>('');
  readonly subtext = input<string>('');
  readonly trend = input<string>('');
  readonly trendTone = input<'positive' | 'negative' | 'neutral'>('neutral');
  readonly variant = input<UiKpiVariant>('default');

  protected readonly cardClasses = computed(() => {
    const base = 'rounded-lg border p-3.5 sm:p-4 @md:p-5 flex flex-col justify-between transition-all duration-150';
    if (this.variant() === 'highlight') {
      return `${base} bg-gradient-to-br from-teal-900 to-teal-800 border-teal-700/60 text-white shadow-ds-md`;
    }
    return `${base} bg-surface border-line text-ink shadow-ds-sm`;
  });

  protected readonly labelClasses = computed(() =>
    this.variant() === 'highlight'
      ? 'text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-teal-200'
      : 'text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-muted'
  );

  protected readonly valueClasses = computed(() =>
    this.variant() === 'highlight'
      ? 'font-mono text-xl sm:text-2xl font-bold tabular-nums text-white leading-none'
      : 'font-mono text-xl sm:text-2xl font-bold tabular-nums text-ink leading-none'
  );

  protected readonly unitClasses = computed(() =>
    this.variant() === 'highlight'
      ? 'text-xs font-semibold text-teal-200'
      : 'text-xs font-semibold text-ink-muted'
  );

  protected readonly subtextClasses = computed(() =>
    this.variant() === 'highlight' ? 'text-xs text-teal-100/80' : 'text-xs text-ink-muted'
  );

  protected readonly footerBorderClass = computed(() =>
    this.variant() === 'highlight' ? 'border-t border-white/10' : 'border-t border-line'
  );

  protected readonly trendBadgeVariant = computed<UiBadgeVariant>(() => {
    if (this.variant() === 'highlight') return 'gold';
    if (this.trendTone() === 'positive') return 'success';
    if (this.trendTone() === 'negative') return 'danger';
    return 'neutral';
  });
}
