import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiBadgeComponent } from '../badge/ui-badge.component';

/**
 * Form field wrapper providing consistent label, required asterisk,
 * optional badge tag, validation error message, and helper hint text.
 */
@Component({
  selector: 'app-ui-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiBadgeComponent],
  template: `
    <div class="flex flex-col gap-1.5 w-full">
      @if (label() || badge()) {
        <div class="flex items-center justify-between gap-2">
          @if (label()) {
            <label
              [attr.for]="htmlFor() || null"
              class="text-[13px] font-semibold text-ink flex items-center gap-1 m-0"
            >
              <span>{{ label() }}</span>
              @if (required()) {
                <span class="text-danger-500" aria-hidden="true">*</span>
              }
            </label>
          }

          @if (badge()) {
            <app-ui-badge variant="brand" size="sm">{{ badge() }}</app-ui-badge>
          }
        </div>
      }

      <div class="relative">
        <ng-content />
      </div>

      @if (error()) {
        <p class="text-xs font-medium text-danger-700 dark:text-red-300 m-0" role="alert" aria-live="polite">
          {{ error() }}
        </p>
      } @else if (hint()) {
        <p class="text-xs text-ink-muted m-0">
          {{ hint() }}
        </p>
      }
    </div>
  `,
})
export class UiFormFieldComponent {
  readonly label = input<string>('');
  readonly htmlFor = input<string>('');
  readonly hint = input<string>('');
  readonly error = input<string | null>(null);
  readonly required = input<boolean>(false);
  readonly badge = input<string>('');
}
