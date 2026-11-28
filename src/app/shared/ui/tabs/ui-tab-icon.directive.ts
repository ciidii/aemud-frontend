import { Directive, inject, TemplateRef } from '@angular/core';

/**
 * Marks a template as the leading icon inside an `<app-ui-tab>`.
 */
@Directive({
  selector: 'ng-template[appTabIcon]',
})
export class UiTabIconDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
