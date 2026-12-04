import {DialogRef} from '@angular/cdk/dialog';
import {ChangeDetectionStrategy, Component, inject, input, output} from '@angular/core';
import {LucideX} from '@lucide/angular';
import {UiButtonDirective} from '../button/ui-button.directive';

/**
 * Responsive dialog surface: renders as a Bottom Sheet on mobile (`< 768px`)
 * and as a centered modal card on desktop (`>= 768px`).
 */
@Component({
  selector: 'app-ui-dialog-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideX, UiButtonDirective],
  template: `
    <div class="bg-elevated text-ink border border-line shadow-ds-lg rounded-t-xl md:rounded-xl overflow-hidden flex flex-col max-h-[90dvh]">
      <!-- Drag handle indicator visible on mobile bottom sheets -->
      <div class="flex justify-center pt-2.5 pb-1 md:hidden shrink-0" aria-hidden="true">
        <span class="h-1 w-10 rounded-full bg-line-strong"></span>
      </div>

      <!-- Header -->
      <div class="flex items-start justify-between gap-3 px-4 py-3.5 md:px-5 md:py-4 border-b border-line shrink-0">
        <div class="min-w-0">
          <h2 class="font-display text-lg font-bold text-ink m-0">
            {{ title() }}
          </h2>
          @if (subtitle()) {
            <p class="text-xs text-ink-muted mt-0.5 mb-0">
              {{ subtitle() }}
            </p>
          }
        </div>
        @if (dialogRef || closable()) {
          <button
            type="button"
            appUiButton
            variant="ghost"
            size="icon"
            aria-label="Fermer"
            (click)="handleClose()"
          >
            <svg lucideX [size]="18" />
          </button>
        }
      </div>

      <!-- Body -->
      <div class="p-4 md:p-5 overflow-y-auto overscroll-contain flex-1 min-h-0">
        <ng-content />
      </div>

      <!-- Optional Footer -->
      <div class="px-4 py-3 md:px-5 md:py-3.5 aemud-dialog-footer-safe border-t border-line bg-subtle/50 flex flex-wrap items-center justify-end gap-2 empty:hidden shrink-0 [&>button]:flex-1 sm:[&>button]:flex-initial [&>a]:flex-1 sm:[&>a]:flex-initial">
        <ng-content select="[dialog-footer]" />
      </div>
    </div>
  `,
})
export class UiDialogShellComponent {
  readonly dialogRef = inject(DialogRef, { optional: true });
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly closable = input<boolean>(false);

  readonly closed = output<void>();

  protected handleClose(): void {
    this.dialogRef?.close();
    this.closed.emit();
  }
}
