import {CdkTrapFocus} from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  input,
  output,
  viewChild,
} from '@angular/core';
import {LucideX} from '@lucide/angular';
import {UiButtonDirective} from '../button/ui-button.directive';
import {attachDialogLifecycle} from './ui-scroll-lock.service';

/**
 * Responsive slide-over drawer: renders from the right on desktop (`>= 768px`)
 * and as a Bottom Sheet on mobile (`< 768px`), ideal for filter panels.
 */
@Component({
  selector: 'app-ui-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideX, UiButtonDirective, CdkTrapFocus],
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
        class="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end aemud-dialog-backdrop"
        (click)="onBackdropClick($event)"
        (keydown.escape)="onEscapeKey($event)"
      >
        <div class="aemud-drawer-panel bg-elevated text-ink border-t md:border-t-0 md:border-l border-line shadow-ds-lg rounded-t-xl md:rounded-none flex flex-col overflow-hidden">
          <div class="flex justify-center pt-2.5 pb-1 md:hidden shrink-0" aria-hidden="true">
            <span class="h-1 w-10 rounded-full bg-line-strong"></span>
          </div>

          <header class="flex items-start justify-between gap-3 px-4 py-3.5 md:px-5 md:py-4 border-b border-line shrink-0">
            <div class="min-w-0">
              <h2 class="font-display text-lg font-bold text-ink m-0">{{ title() }}</h2>
              @if (subtitle()) {
                <p class="text-xs text-ink-muted m-0 mt-0.5">{{ subtitle() }}</p>
              }
            </div>
            <button
              type="button"
              appUiButton
              variant="ghost"
              size="icon"
              aria-label="Fermer le panneau"
              (click)="closed.emit()"
            >
              <svg lucideX [size]="18" />
            </button>
          </header>

          <div class="p-4 md:p-5 overflow-y-auto overscroll-contain flex-1 min-h-0">
            <ng-content />
          </div>

          <div class="px-4 py-3 md:px-5 md:py-3.5 aemud-dialog-footer-safe border-t border-line bg-subtle/50 flex flex-wrap items-center justify-end gap-2 empty:hidden shrink-0 [&>button]:flex-1 sm:[&>button]:flex-initial [&>a]:flex-1 sm:[&>a]:flex-initial">
            <ng-content select="[drawer-footer]" />
          </div>
        </div>
      </div>
    }
  `,
})
export class UiDrawerComponent {
  readonly open = input<boolean>(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');

  readonly closed = output<void>();

  private readonly dialogRoot = viewChild<ElementRef<HTMLElement>>('dialogRoot');

  protected readonly onEscapeKey = attachDialogLifecycle({
    open: () => this.open(),
    closable: () => true,
    dialogEl: () => this.dialogRoot()?.nativeElement ?? null,
    onClose: () => this.closed.emit(),
  });

  @HostListener('document:keydown.escape', ['$event'])
  protected onDocumentEscape(event: Event): void {
    this.onEscapeKey(event);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
