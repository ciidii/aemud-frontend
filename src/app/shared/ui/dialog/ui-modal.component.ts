import {CdkTrapFocus} from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  input,
  output,
  viewChild,
} from '@angular/core';
import {UiDialogShellComponent} from './ui-dialog-shell.component';
import {attachDialogLifecycle} from './ui-scroll-lock.service';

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
  imports: [UiDialogShellComponent, CdkTrapFocus],
  template: `
    @if (open()) {
      <div
        #dialogRoot
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        [attr.aria-label]="title()"
        class="fixed inset-0 z-50 flex items-end md:items-center justify-center aemud-dialog-backdrop md:p-4"
        (click)="onBackdropClick($event)"
        (keydown.escape)="onEscapeKey($event)"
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

  private readonly dialogRoot = viewChild<ElementRef<HTMLElement>>('dialogRoot');

  protected readonly panelClasses = computed(
    () => `aemud-dialog-panel w-full ${SIZE_CLASSES[this.size()]}`
  );

  protected readonly onEscapeKey = attachDialogLifecycle({
    open: () => this.open(),
    closable: () => this.closable(),
    dialogEl: () => this.dialogRoot()?.nativeElement ?? null,
    onClose: () => this.closed.emit(),
  });

  @HostListener('document:keydown.escape', ['$event'])
  protected onDocumentEscape(event: Event): void {
    this.onEscapeKey(event);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (this.closeOnBackdrop() && event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
