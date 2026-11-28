import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideInbox } from '@lucide/angular';

@Component({
  selector: 'app-ui-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideInbox],
  template: `
    <div class="flex flex-col items-center justify-center text-center py-10 px-5 rounded-lg border border-dashed border-line-strong bg-subtle/40">
      <div class="h-12 w-12 rounded-full bg-brand-soft text-brand flex items-center justify-center mb-3">
        <svg lucideInbox [size]="24" [strokeWidth]="1.75" />
      </div>
      <h3 class="font-display text-lg font-semibold text-ink m-0">
        {{ title() }}
      </h3>
      @if (description()) {
        <p class="text-sm text-ink-muted max-w-md mt-1.5 mb-0">
          {{ description() }}
        </p>
      }
      <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
        <ng-content select="[actions]" />
      </div>
    </div>
  `,
})
export class UiEmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
}
