import {ChangeDetectionStrategy, Component, computed, input, model, output} from '@angular/core';
import {LucideCheck} from '@lucide/angular';

export interface UiStepperStep {
  id: string;
  label: string;
  description?: string;
  hasError?: boolean;
  disabled?: boolean;
}

/**
 * Multi-step wizard navigation indicator.
 * Shows full numbered steps with connectors on desktop (`>= 768px`)
 * and a compact progress summary on mobile.
 */
@Component({
  selector: 'app-ui-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCheck],
  template: `
    <nav [attr.aria-label]="ariaLabel()" class="@container rounded-lg border border-line bg-surface p-3.5 @md:p-4 shadow-ds-sm">
      <!-- Vue Desktop (>= 768px) : Piste numérotée -->
      <ol class="hidden @md:flex items-center justify-between gap-2 m-0 p-0 list-none">
        @for (step of steps(); track step.id; let idx = $index; let last = $last) {
          @let isCurrent = idx === currentIndex();
          @let isDone = idx < currentIndex();
          <li class="flex items-center gap-2 min-w-0" [class.flex-1]="!last">
            <button
              type="button"
              [disabled]="step.disabled || (!allowStepClick() && idx > currentIndex())"
              [attr.aria-current]="isCurrent ? 'step' : null"
              (click)="selectStep(idx)"
              class="inline-flex items-center gap-2.5 bg-transparent border-0 p-1 rounded-md text-left cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand group"
            >
              <span
                class="h-8 w-8 rounded-full text-xs font-display font-bold inline-flex items-center justify-center shrink-0 transition-colors border"
                [class.bg-brand]="isCurrent || isDone"
                [class.border-brand]="isCurrent || isDone"
                [class.text-white]="isCurrent || isDone"
                [class.ring-4]="isCurrent"
                [class.ring-brand/20]="isCurrent"
                [class.bg-subtle]="!isCurrent && !isDone"
                [class.border-line-strong]="!isCurrent && !isDone && !step.hasError"
                [class.border-danger-500]="step.hasError && !isCurrent"
                [class.text-ink-muted]="!isCurrent && !isDone && !step.hasError"
                [class.text-danger-700]="step.hasError && !isCurrent"
              >
                @if (isDone && !step.hasError) {
                  <svg lucideCheck [size]="15" [strokeWidth]="2.5" />
                } @else {
                  <span>{{ idx + 1 }}</span>
                }
              </span>

              <span class="min-w-0">
                <span
                  class="block font-display text-xs font-bold truncate"
                  [class.text-ink]="isCurrent || isDone"
                  [class.text-ink-muted]="!isCurrent && !isDone"
                >
                  {{ step.label }}
                </span>
                @if (step.description) {
                  <span class="block text-[11px] text-ink-subtle truncate">
                    {{ step.description }}
                  </span>
                }
              </span>
            </button>

            @if (!last) {
              <div
                class="h-0.5 flex-1 rounded-full transition-colors mx-1"
                [class.bg-brand]="idx < currentIndex()"
                [class.bg-line]="idx >= currentIndex()"
                aria-hidden="true"
              ></div>
            }
          </li>
        }
      </ol>

      <!-- Vue Mobile (< 768px) : Indicateur compact + barre de progression -->
      <div class="@md:hidden flex flex-col gap-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="text-[11px] font-bold uppercase tracking-wider text-brand block">
              Étape {{ currentIndex() + 1 }} sur {{ steps().length }}
            </span>
            @if (activeStep(); as current) {
              <span class="font-display text-sm font-bold text-ink truncate block">
                {{ current.label }}
              </span>
            }
          </div>

          <div class="flex items-center gap-0.5 shrink-0 -mr-1.5">
            @for (step of steps(); track step.id; let idx = $index) {
              <button
                type="button"
                [disabled]="step.disabled || (!allowStepClick() && idx > currentIndex())"
                [attr.aria-label]="'Étape ' + (idx + 1) + ' : ' + step.label"
                [attr.aria-current]="idx === currentIndex() ? 'step' : null"
                (click)="selectStep(idx)"
                class="h-11 min-w-[30px] px-1 inline-flex items-center justify-center rounded-full border-0 bg-transparent cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span
                  aria-hidden="true"
                  class="h-2.5 rounded-full transition-all"
                  [class.w-6]="idx === currentIndex()"
                  [class.w-2.5]="idx !== currentIndex()"
                  [class.bg-brand]="idx <= currentIndex()"
                  [class.bg-line-strong]="idx > currentIndex()"
                ></span>
              </button>
            }
          </div>
        </div>

        <div class="h-1.5 w-full rounded-full bg-subtle overflow-hidden" aria-hidden="true">
          <div
            class="h-full bg-brand transition-all duration-200 rounded-full"
            [style.width.%]="progressPercent()"
          ></div>
        </div>
      </div>
    </nav>
  `,
})
export class UiStepperComponent {
  readonly steps = input.required<readonly UiStepperStep[]>();
  readonly currentIndex = model<number>(0);
  readonly allowStepClick = input<boolean>(true);
  readonly controlled = input<boolean>(false);
  readonly ariaLabel = input<string>('Progression du formulaire');

  readonly stepChange = output<number>();

  protected readonly activeStep = computed(() => this.steps()[this.currentIndex()] ?? null);

  protected readonly progressPercent = computed(() => {
    const total = this.steps().length;
    if (total <= 1) return 100;
    return Math.round(((this.currentIndex() + 1) / total) * 100);
  });

  protected selectStep(index: number): void {
    const step = this.steps()[index];
    if (!step || step.disabled) return;
    if (!this.allowStepClick() && index > this.currentIndex()) return;
    if (!this.controlled()) {
      this.currentIndex.set(index);
    }
    this.stepChange.emit(index);
  }
}
