import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {LucideCircleAlert, LucideCircleCheck, LucideInfo} from '@lucide/angular';

export type UiCalloutTone = 'info' | 'success' | 'warning' | 'danger' | 'brand';

const TONE_CLASSES: Record<UiCalloutTone, string> = {
  info: 'border-info-500/30 bg-info-50 text-info-700 dark:bg-sky-500/10 dark:text-sky-200',
  success:
    'border-success-500/30 bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-emerald-200',
  warning:
    'border-warning-500/30 bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-amber-200',
  danger:
    'border-danger-500/30 bg-danger-50 text-danger-700 dark:bg-danger-500/15 dark:text-red-200',
  brand:
    'border-teal-200 bg-brand-soft text-teal-800 dark:border-teal-700/40 dark:text-teal-200',
};

/**
 * Semantic inline callout banner for contextual notices, alerts, and guidance.
 */
@Component({
  selector: 'app-ui-callout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideInfo, LucideCircleCheck, LucideCircleAlert],
  template: `
    <div [attr.role]="tone() === 'danger' || tone() === 'warning' ? 'alert' : 'note'" [class]="wrapperClasses()">
      <span class="shrink-0 mt-0.5 inline-flex">
        @switch (tone()) {
          @case ('success') {
            <svg lucideCircleCheck [size]="16" />
          }
          @case ('warning') {
            <svg lucideCircleAlert [size]="16" />
          }
          @case ('danger') {
            <svg lucideCircleAlert [size]="16" />
          }
          @default {
            <svg lucideInfo [size]="16" />
          }
        }
      </span>

      <div class="min-w-0 flex-1 flex flex-col gap-0.5 text-xs leading-relaxed">
        @if (title()) {
          <div class="font-display font-bold text-sm leading-snug">{{ title() }}</div>
        }
        <div>
          <ng-content />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2 w-full @sm:w-auto @sm:ml-auto shrink-0 empty:hidden">
        <ng-content select="[callout-actions]" />
      </div>
    </div>
  `,
})
export class UiCalloutComponent {
  readonly tone = input<UiCalloutTone>('info');
  readonly title = input<string>('');

  protected readonly wrapperClasses = computed(
    () =>
      `rounded-md border px-3.5 py-2.5 flex flex-wrap @sm:flex-nowrap items-start gap-2.5 ${TONE_CLASSES[this.tone()]}`
  );
}
