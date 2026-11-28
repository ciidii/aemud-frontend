import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideChevronRight } from '@lucide/angular';

export interface UiBreadcrumbItem {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-ui-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideArrowLeft, LucideChevronRight],
  template: `
    <header class="@container flex flex-col gap-3 pb-4 border-b border-line">
      @if (backLink() || breadcrumbs().length > 0) {
        <div class="flex items-center flex-wrap gap-2.5">
          @if (backLink()) {
            <a
              [routerLink]="backLink()"
              class="h-8 w-8 rounded-full border border-line bg-surface text-ink hover:border-brand hover:text-brand inline-flex items-center justify-center transition-colors no-underline shrink-0"
              [title]="eyebrow() || 'Retour'"
              [attr.aria-label]="eyebrow() || 'Retour'"
            >
              <svg lucideArrowLeft [size]="15" />
            </a>
          }

          @if (breadcrumbs().length > 0) {
            <nav aria-label="Fil d'Ariane" class="flex items-center flex-wrap gap-1 text-xs text-ink-muted min-w-0">
              @for (item of breadcrumbs(); track item.label; let last = $last) {
                @if (item.link && !last) {
                  <a [routerLink]="item.link" class="text-ink-muted no-underline hover:text-brand transition-colors">
                    {{ item.label }}
                  </a>
                } @else {
                  <span [class.font-semibold]="last" [class.text-ink]="last" class="truncate max-w-[220px] @sm:max-w-none">
                    {{ item.label }}
                  </span>
                }
                @if (!last) {
                  <svg lucideChevronRight [size]="13" class="text-ink-subtle shrink-0" />
                }
              }
            </nav>
          } @else if (backLink() && eyebrow()) {
            <a
              [routerLink]="backLink()"
              class="text-xs font-semibold text-brand no-underline hover:underline"
            >
              {{ eyebrow() }}
            </a>
          }
        </div>
      }

      <div class="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
        <div class="min-w-0">
          @if (eyebrow() && !backLink()) {
            <p class="text-[11px] font-bold uppercase tracking-wider text-brand m-0 mb-1">
              {{ eyebrow() }}
            </p>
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
