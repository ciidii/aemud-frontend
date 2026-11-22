import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight } from '@lucide/angular';

export interface UiBreadcrumbItem {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-ui-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideChevronRight],
  template: `
    <header class="@container flex flex-col gap-3 pb-4 border-b border-line">
      @if (breadcrumbs().length > 0) {
        <nav aria-label="Fil d'Ariane" class="flex items-center flex-wrap gap-1 text-xs text-ink-muted">
          @for (item of breadcrumbs(); track item.label; let last = $last) {
            @if (item.link && !last) {
              <a [routerLink]="item.link" class="text-ink-muted no-underline hover:text-brand transition-colors">
                {{ item.label }}
              </a>
            } @else {
              <span [class.font-semibold]="last" [class.text-ink]="last">{{ item.label }}</span>
            }
            @if (!last) {
              <svg lucideChevronRight [size]="13" class="text-ink-subtle shrink-0" />
            }
          }
        </nav>
      }

      <div class="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
        <div class="min-w-0">
          @if (eyebrow()) {
            @if (backLink()) {
              <a
                [routerLink]="backLink()"
                class="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-brand no-underline hover:underline mb-1"
              >
                ← {{ eyebrow() }}
              </a>
            } @else {
              <p class="text-[11px] font-bold uppercase tracking-wider text-brand m-0 mb-1">
                {{ eyebrow() }}
              </p>
            }
          }

          <div class="flex flex-wrap items-center gap-2.5">
            <h1 class="font-display text-[22px] @md:text-[28px] font-bold tracking-tight text-ink leading-tight m-0">
              {{ title() }}
            </h1>
            <div class="inline-flex flex-wrap items-center gap-2 empty:hidden">
              <ng-content select="[title-meta]" />
            </div>
          </div>

          @if (subtitle()) {
            <p class="text-sm text-ink-muted leading-relaxed mt-1.5 mb-0">
              {{ subtitle() }}
            </p>
          }
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0 empty:hidden">
          <ng-content select="[actions]" />
        </div>
      </div>
    </header>
  `,
})
export class UiPageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly eyebrow = input<string>('');
  readonly backLink = input<string | null>(null);
  readonly breadcrumbs = input<UiBreadcrumbItem[]>([]);
}
