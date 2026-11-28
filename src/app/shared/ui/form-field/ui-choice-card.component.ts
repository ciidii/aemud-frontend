import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideCheck } from '@lucide/angular';

/**
 * Interactive selectable card tile for radio choices, wizard profile selection,
 * or export format selection with accessible selected state.
 */
@Component({
  selector: 'app-ui-choice-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck],
  template: `
    <button
      type="button"
      [attr.aria-pressed]="selected()"
      [disabled]="disabled()"
      (click)="selectedChange.emit()"
      [class]="cardClasses()"
    >
      <div class="flex items-center gap-3 min-w-0">
        <div
          class="h-9 w-9 rounded-md inline-flex items-center justify-center shrink-0 transition-colors empty:hidden"
          [class.bg-brand]="selected()"
          [class.text-white]="selected()"
          [class.bg-subtle]="!selected()"
          [class.text-ink-muted]="!selected()"
        >
          <ng-content select="[choice-icon]" />
        </div>

        <div class="min-w-0 text-left">
          <div class="font-display text-sm font-bold text-ink truncate">
            {{ title() }}
          </div>
          @if (description()) {
            <div class="text-xs text-ink-muted mt-0.5 line-clamp-2">
              {{ description() }}
            </div>
          }
        </div>
      </div>

      <span
        class="h-5 w-5 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors"
        [class.bg-brand]="selected()"
        [class.border-brand]="selected()"
        [class.text-white]="selected()"
        [class.border-line-strong]="!selected()"
        [class.bg-surface]="!selected()"
        aria-hidden="true"
      >
        @if (selected()) {
          <svg lucideCheck [size]="12" [strokeWidth]="3" />
        }
      </span>
    </button>
  `,
})
export class UiChoiceCardComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly selected = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  readonly selectedChange = output<void>();

  protected readonly cardClasses = computed(() => {
    const base =
      'w-full rounded-lg border p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';
    return this.selected()
      ? `${base} border-brand bg-brand-soft/60`
      : `${base} border-line bg-surface hover:bg-subtle/60 hover:border-line-strong`;
  });
}
