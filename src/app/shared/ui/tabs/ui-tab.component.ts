import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  input,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { UiTabIconDirective } from './ui-tab-icon.directive';

/**
 * Declarative tab item used inside `<app-ui-tabs>`.
 */
@Component({
  selector: 'app-ui-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #panelContent>
      <ng-content />
    </ng-template>
  `,
})
export class UiTabComponent {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly badge = input<string | number | null>(null);
  readonly disabled = input<boolean>(false);

  readonly iconDirective = contentChild(UiTabIconDirective);
  readonly panelTemplate = viewChild<TemplateRef<unknown>>('panelContent');
}
