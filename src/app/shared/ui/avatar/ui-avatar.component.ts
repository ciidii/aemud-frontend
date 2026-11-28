import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type UiAvatarStatus = 'online' | 'offline' | 'busy' | null;

const SIZE_CLASSES: Record<UiAvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

const PALETTE = [
  'bg-teal-600 text-white',
  'bg-teal-800 text-teal-100',
  'bg-gold-500 text-teal-950',
  'bg-sky-700 text-white',
  'bg-emerald-700 text-white',
];

@Component({
  selector: 'app-ui-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="relative inline-flex shrink-0">
      @if (src()) {
        <img
          [src]="src()"
          [alt]="name()"
          [class]="containerClasses() + ' object-cover'"
        />
      } @else {
        <span [class]="containerClasses() + ' ' + toneClass()" [attr.aria-label]="name()">
          {{ initials() }}
        </span>
      }
      @if (status()) {
        <span
          [class]="statusDotClasses()"
          [attr.aria-label]="status()"
        ></span>
      }
    </span>
  `,
})
export class UiAvatarComponent {
  readonly name = input<string>('AEMUD');
  readonly src = input<string | null>(null);
  readonly size = input<UiAvatarSize>('md');
  readonly status = input<UiAvatarStatus>(null);

  protected readonly initials = computed(() => {
    const parts = this.name().trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'AE';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  protected readonly toneClass = computed(() => {
    const text = this.name();
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return PALETTE[hash % PALETTE.length];
  });

  protected readonly containerClasses = computed(
    () =>
      `inline-flex items-center justify-center rounded-full font-display font-bold select-none ring-2 ring-surface ${SIZE_CLASSES[this.size()]}`
  );

  protected readonly statusDotClasses = computed(() => {
    const color =
      this.status() === 'online'
        ? 'bg-success-500'
        : this.status() === 'busy'
          ? 'bg-warning-500'
          : 'bg-ink-subtle';
    return `absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-surface ${color}`;
  });
}
