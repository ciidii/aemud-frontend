import { Directive, inject, input, TemplateRef } from '@angular/core';

/**
 * Marks an `<ng-template>` as the custom cell renderer for a specific column key
 * inside `<app-ui-data-table>`.
 */
@Directive({
  selector: 'ng-template[appTableCell]',
})
export class UiTableCellDirective {
  readonly columnKey = input.required<string>({ alias: 'appTableCell' });
  readonly template = inject(TemplateRef<unknown>);
}

/**
 * Marks an `<ng-template>` as the custom mobile card renderer (`< 768px`)
 * inside `<app-ui-data-table>`.
 */
@Directive({
  selector: 'ng-template[appTableMobileCard]',
})
export class UiTableMobileCardDirective {
  readonly template = inject(TemplateRef<unknown>);
}
