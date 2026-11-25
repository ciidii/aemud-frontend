import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { UiDialogShellComponent } from './ui-dialog-shell.component';

export type UiModalSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<UiModalSize, string> = {
  sm: 'md:max-w-[440px]',
  md: 'md:max-w-[560px]',
  lg: 'md:max-w-[760px]',
  xl: 'md:max-w-[960px]',
};

/**
 * Declarative modal / mobile Bottom-Sheet wrapper built around `<app-ui-dialog-shell>`.
 * Handles backdrop overlay, Escape key, close button (`×`), and responsive sizing.
 */
@Component({
  selector: 'app-ui-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiDialogShellComponent],
  template: `
    @if (open()) {
      <div
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="title()"
        class="fixed inset-0 z-50 flex items-end md:items-center justify-center aemud-dialog-backdrop md:p-4"
        (click)="onBackdropClick($event)"
        (keydown.escape)="closed.emit()"
      >
        <div [class]="panelClasses()">
          <app-ui-dialog-shell
            [title]="title()"
            [subtitle]="subtitle()"
            [closable]="closable()"
            (closed)="closed.emit()"
          >
            <ng-content />
            <ng-content select="[modal-footer]" dialog-footer />
          </app-ui-dialog-shell>
        </div>
      </div>
    }
  `,
})
export class UiModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly size = input<UiModalSize>('md');
  readonly closable = input<boolean>(true);
  readonly closeOnBackdrop = input<boolean>(true);

  readonly closed = output<void>();

  protected readonly panelClasses = computed(
    () => `aemud-dialog-panel w-full ${SIZE_CLASSES[this.size()]}`
  );

  protected onBackdropClick(event: MouseEvent): void {
    if (this.closeOnBackdrop() && event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
