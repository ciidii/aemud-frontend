import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {LucideShieldCheck} from '@lucide/angular';
import {AuthBrandLogoComponent} from '../auth-brand-logo/auth-brand-logo.component';

@Component({
  selector: 'app-auth-form-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthBrandLogoComponent, LucideShieldCheck],
  template: `
    <div
      class="rounded-2xl bg-surface/93 dark:bg-surface/90 backdrop-blur-xl border border-white/35 dark:border-white/15 shadow-2xl p-5 sm:p-6 text-ink"
    >
      <div class="flex flex-col gap-2 pb-4 mb-4 border-b border-line/70">
        <app-auth-brand-logo class="mb-1" />

        @if (badge(); as badgeLabel) {
          <span
            class="hidden lg:inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-soft text-brand border border-brand/20"
          >
            <svg lucideShieldCheck [size]="13" />
            <span>{{ badgeLabel }}</span>
          </span>
        }

        <h2 class="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight m-0">
          {{ title() }}
        </h2>
        <p class="text-xs sm:text-sm text-ink-muted m-0 leading-relaxed">
          {{ subtitle() }}
        </p>
      </div>

      <ng-content />
    </div>
  `,
})
export class AuthFormShellComponent {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly badge = input<string | null>(null);
}
