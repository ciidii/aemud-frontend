import { ChangeDetectionStrategy, Component, computed, forwardRef, input, model, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type UiSwitchSurface = 'plain' | 'bordered';

/**
 * Accessible toggle switch compatible with both Signal `[(checked)]`
 * and Angular Reactive/Template-driven Forms (`ControlValueAccessor`).
 */
@Component({
  selector: 'app-ui-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiSwitchComponent),
      multi: true,
    },
  ],
  template: `
    <div [class]="containerClasses()">
      @if (label() || description()) {
        <div class="min-w-0 flex-1">
          @if (label()) {
            <div class="text-sm font-semibold text-ink">{{ label() }}</div>
          }
          @if (description()) {
            <div class="text-xs text-ink-muted mt-0.5">{{ description() }}</div>
          }
        </div>
      }

      <button
        type="button"
        role="switch"
        [id]="inputId() || null"
        [attr.aria-checked]="checked()"
        [attr.aria-label]="ariaLabel() || label() || 'Basculer'"
        [disabled]="isDisabled()"
        (click)="toggle()"
        class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        [class.bg-brand]="checked()"
        [class.border-brand]="checked()"
        [class.bg-subtle]="!checked()"
        [class.border-line-strong]="!checked()"
      >
        <span
          class="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150"
          [class.translate-x-5]="checked()"
          [class.translate-x-1]="!checked()"
        ></span>
      </button>
    </div>
  `,
})
export class UiSwitchComponent implements ControlValueAccessor {
  readonly checked = model<boolean>(false);
  readonly label = input<string>('');
  readonly description = input<string>('');
  readonly inputId = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly surface = input<UiSwitchSurface>('plain');
  readonly disabled = input<boolean>(false);

  private readonly cvaDisabled = signal<boolean>(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected readonly containerClasses = computed(() => {
    const base = 'flex items-center justify-between gap-3';
    return this.surface() === 'bordered'
      ? `${base} rounded-lg border border-line bg-surface px-3.5 py-3 transition-colors`
      : base;
  });

  private onChange?: (val: boolean) => void;
  private onTouched?: () => void;

  writeValue(value: boolean | null): void {
    this.checked.set(Boolean(value));
  }

  registerOnChange(fn: (val: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  protected toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.checked();
    this.checked.set(next);
    this.onChange?.(next);
    this.onTouched?.();
  }
}
