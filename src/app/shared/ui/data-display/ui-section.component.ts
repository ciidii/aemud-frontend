import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

export type UiSectionSurface = 'plain' | 'subtle' | 'bordered';

/**
 * Lightweight section container for structuring page or tab content
 * without excessive nested card borders.
 */
@Component({
  selector: 'app-ui-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="containerClasses()">
      @if (title() || subtitle()) {
        <header [class]="headerClasses()">
          <div class="flex items-start gap-2.5 min-w-0 flex-1">
            <div class="shrink-0 empty:hidden">
              <ng-content select="[section-icon]" />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                @if (title()) {
                  <h2 class="font-display text-base @md:text-lg font-bold text-ink m-0 leading-snug">
                    {{ title() }}
                  </h2>
                }
                <div class="inline-flex flex-wrap items-center gap-1.5 empty:hidden">
                  <ng-content select="[section-meta]" />
                </div>
              </div>
              @if (subtitle()) {
                <p class="text-xs text-ink-muted m-0 mt-0.5 leading-relaxed">
                  {{ subtitle() }}
                </p>
              }
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2 w-full @sm:w-auto @sm:ml-auto shrink-0 empty:hidden">
            <ng-content select="[section-actions]" />
          </div>
        </header>
      }

      <div>
        <ng-content />
      </div>
    </section>
  `,
})
export class UiSectionComponent {
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly surface = input<UiSectionSurface>('plain');
  readonly divided = input<boolean>(true);

  protected readonly containerClasses = computed(() => {
    const base = '@container flex flex-col gap-3.5';
    switch (this.surface()) {
      case 'subtle':
        return `${base} rounded-lg bg-subtle/50 p-4 @md:p-5`;
      case 'bordered':
        return `${base} rounded-lg border border-line bg-surface p-4 @md:p-5`;
      case 'plain':
      default:
        return base;
    }
  });

  protected readonly headerClasses = computed(() => {
    const base = 'flex flex-col gap-2.5 @sm:flex-row @sm:items-center @sm:justify-between';
    return this.divided() ? `${base} pb-3 border-b border-line` : base;
  });
}
