import {ChangeDetectionStrategy, Component, computed, forwardRef, inject, input, signal,} from '@angular/core';
import {LucideCheck, LucideCopy} from '@lucide/angular';
import {ToastService} from '../../../core/services/toast.service';

export type UiDescriptionLayout = 'grid' | 'rows';
export type UiDescriptionColumns = 1 | 2 | 3;

/**
 * Structured Key/Value container (`grid` or horizontal `rows`)
 * for displaying entity details, summaries, and metadata without heavy cards.
 */
@Component({
  selector: 'app-ui-description-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl [class]="listClasses()">
      <ng-content />
    </dl>
  `,
})
export class UiDescriptionListComponent {
  readonly layout = input<UiDescriptionLayout>('grid');
  readonly columns = input<UiDescriptionColumns>(2);

  protected readonly listClasses = computed(() => {
    if (this.layout() === 'rows') {
      return '@container m-0 flex flex-col divide-y divide-line';
    }
    const cols =
      this.columns() === 1
        ? 'grid-cols-1'
        : this.columns() === 3
          ? 'grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3'
          : 'grid-cols-1 @sm:grid-cols-2';
    return `@container m-0 grid gap-x-6 gap-y-4 ${cols}`;
  });
}

/**
 * Single Key/Value entry inside `<app-ui-description-list>`.
 * Supports `[value]` binding or projected rich content (`<app-ui-badge>`, links, etc.).
 */
@Component({
  selector: 'app-ui-description-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCopy, LucideCheck],
  host: {
    '[class]': 'hostClasses()',
  },
  template: `
    @if (isRows()) {
      <div class="py-2.5 flex flex-col @sm:flex-row @sm:items-baseline @sm:justify-between gap-1 @sm:gap-4 text-xs @md:text-sm">
        <dt class="text-ink-muted font-medium shrink-0">{{ label() }}</dt>
        <dd class="m-0 font-medium text-ink @sm:text-right min-w-0 flex items-center @sm:justify-end gap-1.5">
          @if (value() !== undefined) {
            <span [class.font-mono]="mono()" [class.text-ink-subtle]="isEmpty()" class="break-words">
              {{ displayValue() }}
            </span>
          } @else {
            <ng-content />
          }

          @if (copyable() && !isEmpty()) {
            <button
              type="button"
              (click)="copyValue()"
              class="aemud-touch-target -my-2 -mr-2 sm:my-0 sm:mr-0 h-7 w-7 sm:h-6 sm:w-6 rounded inline-flex items-center justify-center text-ink-muted hover:text-brand hover:bg-subtle border-0 bg-transparent cursor-pointer shrink-0 transition-colors"
              [title]="'Copier : ' + displayValue()"
              [attr.aria-label]="'Copier ' + label()"
            >
              @if (copied()) {
                <svg lucideCheck [size]="13" class="text-success-500" />
              } @else {
                <svg lucideCopy [size]="13" />
              }
            </button>
          }
        </dd>
      </div>
    } @else {
      <div class="flex flex-col gap-0.5 text-sm min-w-0">
        <dt class="text-xs text-ink-muted font-medium">{{ label() }}</dt>
        <dd class="m-0 font-medium text-ink min-w-0 flex items-center gap-1.5">
          @if (value() !== undefined) {
            <span [class.font-mono]="mono()" [class.text-ink-subtle]="isEmpty()" class="break-words">
              {{ displayValue() }}
            </span>
          } @else {
            <ng-content />
          }

          @if (copyable() && !isEmpty()) {
            <button
              type="button"
              (click)="copyValue()"
              class="aemud-touch-target -my-2 -mr-2 sm:my-0 sm:mr-0 h-7 w-7 sm:h-6 sm:w-6 rounded inline-flex items-center justify-center text-ink-muted hover:text-brand hover:bg-subtle border-0 bg-transparent cursor-pointer shrink-0 transition-colors"
              [title]="'Copier : ' + displayValue()"
              [attr.aria-label]="'Copier ' + label()"
            >
              @if (copied()) {
                <svg lucideCheck [size]="13" class="text-success-500" />
              } @else {
                <svg lucideCopy [size]="13" />
              }
            </button>
          }
        </dd>
      </div>
    }
  `,
})
export class UiDescriptionItemComponent {
  private readonly parent = inject(forwardRef(() => UiDescriptionListComponent), { optional: true });
  private readonly toast = inject(ToastService);

  readonly label = input.required<string>();
  readonly value = input<string | number | null | undefined>(undefined);
  readonly emptyText = input<string>('—');
  readonly mono = input<boolean>(false);
  readonly copyable = input<boolean>(false);
  readonly span = input<1 | 2>(1);

  readonly copied = signal(false);

  protected readonly isRows = computed(() => this.parent?.layout() === 'rows');

  protected readonly isEmpty = computed(() => {
    const val = this.value();
    return val === null || val === undefined || String(val).trim() === '';
  });

  protected readonly displayValue = computed(() => {
    const val = this.value();
    return this.isEmpty() ? this.emptyText() : String(val);
  });

  protected readonly hostClasses = computed(() => {
    if (!this.isRows() && this.span() === 2) {
      return 'block min-w-0 col-span-full';
    }
    return 'block min-w-0';
  });

  protected copyValue(): void {
    if (this.isEmpty()) return;
    const text = this.displayValue();
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        this.copied.set(true);
        this.toast.success(`${this.label()} copié`);
        setTimeout(() => this.copied.set(false), 1600);
      })
      .catch(() => {
        this.toast.info(`${this.label()} : ${text}`);
      });
  }
}
