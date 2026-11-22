import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-ui-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-1.5 w-full">
      @if (label()) {
        <label
          [attr.for]="htmlFor() || null"
          class="text-[13px] font-semibold text-ink flex items-center gap-1"
        >
          <span>{{ label() }}</span>
          @if (required()) {
            <span class="text-danger-500" aria-hidden="true">*</span>
          }
        </label>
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
}
