import { computed, Directive, ElementRef, inject, input } from '@angular/core';

export type UiControlSize = 'sm' | 'md';
export type UiControlState = 'default' | 'invalid' | 'valid' | 'pending';

/**
 * Applies unified Design System input/select/textarea styling, focus ring,
 * touch sizing (44px on `md`), and semantic validation state styling.
 */
@Directive({
  selector: 'input[appUiControl], select[appUiControl], textarea[appUiControl]',
  host: {
    '[class]': 'hostClasses()',
    '[attr.data-state]': 'state()',
    '[attr.aria-invalid]': 'state() === "invalid" ? "true" : null',
  },
})
export class UiControlDirective {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly size = input<UiControlSize>('md');
  readonly state = input<UiControlState>('default');
  readonly uiControlClass = input<string>('');

  protected readonly hostClasses = computed(() => {
    const tag = this.elementRef.nativeElement.tagName.toLowerCase();
    const classes = ['aemud-control', `aemud-control--${this.size()}`];
    if (tag === 'textarea') classes.push('aemud-control--textarea');
    if (tag === 'select') classes.push('aemud-control--select');
    if (this.uiControlClass()) classes.push(this.uiControlClass());
    return classes.join(' ');
  });
}
