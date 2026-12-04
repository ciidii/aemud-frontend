import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  inject,
  InjectionToken,
  input,
  model,
} from '@angular/core';
import {LucideChevronDown} from '@lucide/angular';

export type UiAccordionVariant = 'separated' | 'grouped';

interface UiAccordionHost {
  readonly variant: () => UiAccordionVariant;
  notifyExpanded: (item: UiAccordionItemComponent) => void;
}

const UI_ACCORDION_HOST = new InjectionToken<UiAccordionHost>('UI_ACCORDION_HOST');

let nextAccordionId = 0;

/**
 * Collapsible item inside `<app-ui-accordion>`.
 * Supports `[accordion-leading]` and `[accordion-actions]` outside the trigger button.
 */
@Component({
  selector: 'app-ui-accordion-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideChevronDown],
  template: `
    <div [class]="itemClasses()">
      <div class="flex items-center justify-between gap-2 px-4 py-3 bg-surface">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <div class="flex items-center gap-1 shrink-0 empty:hidden">
            <ng-content select="[accordion-leading]" />
          </div>

          <button
            type="button"
            [id]="triggerId"
            [attr.aria-expanded]="expanded()"
            [attr.aria-controls]="panelId"
            [disabled]="disabled()"
            (click)="toggle()"
            class="flex-1 min-w-0 text-left bg-transparent border-0 p-0 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-display font-bold text-sm text-ink truncate">
                  {{ title() }}
                </span>
                @if (badge() !== null && badge() !== undefined && badge() !== '') {
                  <span class="inline-flex items-center px-1.5 py-0.5 sm:px-2 rounded-full text-[10px] sm:text-[11px] font-mono font-semibold bg-subtle text-ink-muted border border-line leading-none">
                    {{ badge() }}
                  </span>
                }
              </div>
              @if (subtitle()) {
                <div class="text-xs text-ink-muted truncate mt-0.5">{{ subtitle() }}</div>
              }
            </div>

            <svg
              lucideChevronDown
              [size]="16"
              class="text-ink-muted shrink-0 transition-transform duration-200"
              [class.rotate-180]="expanded()"
            />
          </button>
        </div>

        <div class="flex items-center gap-1 shrink-0 empty:hidden pl-2 border-l border-line">
          <ng-content select="[accordion-actions]" />
        </div>
      </div>

      @if (expanded()) {
        <div
          role="region"
          [id]="panelId"
          [attr.aria-labelledby]="triggerId"
          class="px-4 py-3.5 border-t border-line bg-subtle/30"
        >
          <ng-content />
        </div>
      }
    </div>
  `,
})
export class UiAccordionItemComponent {
  private readonly parent = inject(UI_ACCORDION_HOST, { optional: true });
  private readonly uid = ++nextAccordionId;

  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly badge = input<string | number | null>(null);
  readonly expanded = model<boolean>(false);
  readonly disabled = input<boolean>(false);

  protected readonly triggerId = `ui-acc-trigger-${this.uid}`;
  protected readonly panelId = `ui-acc-panel-${this.uid}`;

  protected readonly itemClasses = computed(() =>
    this.parent?.variant() === 'grouped'
      ? 'block'
      : 'rounded-lg border border-line bg-surface overflow-hidden shadow-ds-sm'
  );

  protected toggle(): void {
    if (this.disabled()) return;
    const next = !this.expanded();
    this.expanded.set(next);
    if (next) {
      this.parent?.notifyExpanded(this);
    }
  }
}

/**
 * Accessible Accordion container (`separated` or `grouped`).
 */
@Component({
  selector: 'app-ui-accordion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: UI_ACCORDION_HOST, useExisting: UiAccordionComponent }],
  template: `
    <div [class]="wrapperClasses()">
      <ng-content />
    </div>
  `,
})
export class UiAccordionComponent implements UiAccordionHost {
  readonly multiple = input<boolean>(false);
  readonly variant = input<UiAccordionVariant>('separated');

  readonly items = contentChildren(UiAccordionItemComponent);

  protected readonly wrapperClasses = computed(() =>
    this.variant() === 'grouped'
      ? '@container rounded-lg border border-line bg-surface divide-y divide-line overflow-hidden'
      : '@container flex flex-col gap-3'
  );

  notifyExpanded(expandedItem: UiAccordionItemComponent): void {
    if (this.multiple()) return;
    for (const item of this.items()) {
      if (item !== expandedItem && item.expanded()) {
        item.expanded.set(false);
      }
    }
  }
}
