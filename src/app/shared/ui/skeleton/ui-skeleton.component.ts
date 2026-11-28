import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiSkeletonVariant = 'text' | 'circle' | 'rect' | 'kpi';

@Component({
  selector: 'app-ui-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (variant() === 'kpi') {
      <div class="rounded-lg border border-line bg-surface p-5 flex flex-col gap-3" aria-hidden="true">
        <div class="flex items-center justify-between">
          <div class="aemud-skeleton h-3.5 w-24"></div>
          <div class="aemud-skeleton h-9 w-9 rounded-md"></div>
        </div>
        <div class="aemud-skeleton h-7 w-36"></div>
        <div class="aemud-skeleton h-3 w-28"></div>
      </div>
    } @else if (variant() === 'text') {
      <div class="flex flex-col gap-2" aria-hidden="true">
        @for (row of lineIndices(); track row) {
          <div
            class="aemud-skeleton h-3.5"
            [style.width]="row === lines() - 1 && lines() > 1 ? '68%' : width()"
          ></div>
        }
      </div>
    } @else {
      <div
        class="aemud-skeleton"
        [class.rounded-full]="variant() === 'circle'"
        [style.width]="width()"
        [style.height]="height()"
        aria-hidden="true"
      ></div>
    }
  `,
})
export class UiSkeletonComponent {
  readonly variant = input<UiSkeletonVariant>('rect');
  readonly width = input<string>('100%');
  readonly height = input<string>('16px');
  readonly lines = input<number>(1);

  protected readonly lineIndices = computed(() =>
    Array.from({ length: Math.max(1, this.lines()) }, (_, i) => i)
  );
}
