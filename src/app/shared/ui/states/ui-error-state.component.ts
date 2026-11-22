import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideCircleX, LucideRefreshCw } from '@lucide/angular';
import { UiButtonDirective } from '../button/ui-button.directive';

@Component({
  selector: 'app-ui-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCircleX, LucideRefreshCw, UiButtonDirective],
  template: `
    <div
      class="flex flex-col items-center justify-center text-center py-8 px-5 rounded-lg border border-danger-500/25 bg-danger-50 dark:bg-danger-500/10"
      role="alert"
    >
      <div class="h-11 w-11 rounded-full bg-danger-500/15 text-danger-700 dark:text-red-300 flex items-center justify-center mb-3">
        <svg lucideCircleX [size]="22" [strokeWidth]="1.75" />
      </div>
      <h3 class="font-display text-lg font-semibold text-ink m-0">
        {{ title() }}
      </h3>
      <p class="text-sm text-ink-muted max-w-md mt-1 mb-0">
        {{ message() }}
      </p>
      @if (showRetry()) {
        <button
          type="button"
          appUiButton
          variant="secondary"
          size="sm"
          class="mt-4"
          (click)="retry.emit()"
        >
          <svg lucideRefreshCw [size]="15" />
          <span>{{ retryLabel() }}</span>
        </button>
      }
    </div>
  `,
})
export class UiErrorStateComponent {
  readonly title = input<string>('Une erreur est survenue');
  readonly message = input<string>('Impossible de charger ces données pour le moment.');
  readonly retryLabel = input<string>('Réessayer');
  readonly showRetry = input<boolean>(true);
  readonly retry = output<void>();
}
