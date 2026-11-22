import { computed, Directive, input } from '@angular/core';

export type UiButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'ghost'
  | 'danger'
  | 'danger-soft';

export type UiButtonSize = 'sm' | 'md' | 'lg' | 'icon';

/**
 * Applies Design System button styling, touch-target sizing, and loading state
 * to native `<button>` or `<a>` elements.
 */
@Directive({
  selector: '[appUiButton]',
  host: {
    '[class]': 'hostClasses()',
    '[attr.data-loading]': 'loading() ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.aria-disabled]': 'loading() ? "true" : null',
  },
})
export class UiButtonDirective {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');
  readonly loading = input<boolean>(false);
  readonly fullWidth = input<boolean>(false);

  protected readonly hostClasses = computed(() => {
    const classes = ['aemud-btn', `aemud-btn--${this.variant()}`, `aemud-btn--${this.size()}`];
    if (this.fullWidth()) {
      classes.push('aemud-btn--full');
    }
    return classes.join(' ');
  });
}
