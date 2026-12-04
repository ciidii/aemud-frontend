import {NgTemplateOutlet} from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import {UiTabComponent} from './ui-tab.component';

export type UiTabsVariant = 'underline' | 'pills' | 'segmented';
export type UiTabsSize = 'sm' | 'md';

/**
 * Unified accessible Tabs component (`underline`, `pills`, `segmented`).
 * Supports full keyboard navigation (ArrowLeft/ArrowRight/Home/End),
 * horizontal mobile scrolling, optional badges/icons, and `keepAlive` or `navOnly` modes.
 */
@Component({
  selector: 'app-ui-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    class: 'block w-full min-w-0',
  },
  template: `
    <div class="@container flex flex-col gap-4 w-full">
      <div
        #tablistEl
        role="tablist"
        [attr.aria-label]="ariaLabel()"
        [class]="tablistClasses()"
        [style.mask-image]="scrollMaskStyle()"
        [style.-webkit-mask-image]="scrollMaskStyle()"
        (scroll)="updateScrollState()"
      >
        @for (tab of tabs(); track tab.id()) {
          @let active = isTabActive(tab.id());
          <button
            #tabBtn
            type="button"
            role="tab"
            [id]="'ui-tab-' + tab.id()"
            [attr.aria-selected]="active"
            [attr.aria-controls]="navOnly() ? null : 'ui-tabpanel-' + tab.id()"
            [attr.tabindex]="active ? 0 : -1"
            [disabled]="tab.disabled()"
            (click)="selectTab(tab.id(), tab.disabled())"
            (keydown)="onKeydown($event)"
            [class]="getTabClasses(active, tab.disabled())"
          >
            @if (tab.iconDirective(); as iconDir) {
              <span class="inline-flex items-center shrink-0">
                <ng-container [ngTemplateOutlet]="iconDir.template" />
              </span>
            }

            <span>{{ tab.label() }}</span>

            @if (tab.badge() !== null && tab.badge() !== undefined && tab.badge() !== '') {
              <span
                class="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-semibold leading-none"
                [class]="getBadgeClasses(active)"
              >
                {{ tab.badge() }}
              </span>
            }
          </button>
        }
      </div>

      @if (!navOnly()) {
        <div [class]="panelClass()">
          @if (keepAlive()) {
            @for (tab of tabs(); track tab.id()) {
              @if (tab.panelTemplate(); as tpl) {
                @let active = isTabActive(tab.id());
                <div
                  role="tabpanel"
                  [id]="'ui-tabpanel-' + tab.id()"
                  [attr.aria-labelledby]="'ui-tab-' + tab.id()"
                  [hidden]="!active"
                  [attr.tabindex]="active ? 0 : -1"
                  class="focus:outline-none"
                >
                  <ng-container [ngTemplateOutlet]="tpl" />
                </div>
              }
            }
          } @else {
            @if (activeTabComponent(); as currentTab) {
              @if (currentTab.panelTemplate(); as tpl) {
                <div
                  role="tabpanel"
                  [id]="'ui-tabpanel-' + currentTab.id()"
                  [attr.aria-labelledby]="'ui-tab-' + currentTab.id()"
                  tabindex="0"
                  class="focus:outline-none"
                >
                  <ng-container [ngTemplateOutlet]="tpl" />
                </div>
              }
            }
          }
        </div>
      }
    </div>
  `,
})
export class UiTabsComponent {
  readonly activeTab = model<string>('');
  readonly variant = input<UiTabsVariant>('underline');
  readonly size = input<UiTabsSize>('md');
  readonly fullWidth = input<boolean>(false);
  readonly keepAlive = input<boolean>(false);
  readonly navOnly = input<boolean>(false);
  readonly ariaLabel = input<string>('Onglets de navigation');
  readonly panelClass = input<string>('');

  readonly tabChange = output<string>();

  private readonly destroyRef = inject(DestroyRef);

  protected readonly tabs = contentChildren(UiTabComponent);
  protected readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabBtn');
  protected readonly tablistEl = viewChild<ElementRef<HTMLElement>>('tablistEl');

  protected readonly canScrollLeft = signal(false);
  protected readonly canScrollRight = signal(false);

  protected readonly scrollMaskStyle = computed(() => {
    const left = this.canScrollLeft();
    const right = this.canScrollRight();
    if (left && right) {
      return 'linear-gradient(to right, transparent 0, black 20px, black calc(100% - 20px), transparent 100%)';
    }
    if (right) {
      return 'linear-gradient(to right, black 0, black calc(100% - 20px), transparent 100%)';
    }
    if (left) {
      return 'linear-gradient(to right, transparent 0, black 20px, black 100%)';
    }
    return null;
  });

  protected readonly activeTabComponent = computed(() => {
    const list = this.tabs();
    const currentId = this.activeTab();
    return list.find(t => t.id() === currentId) ?? list.find(t => !t.disabled()) ?? null;
  });

  protected readonly tablistClasses = computed(() => {
    const fw = this.fullWidth() ? 'w-full' : '';
    switch (this.variant()) {
      case 'pills':
        return `flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 ${fw}`.trim();
      case 'segmented':
        return `inline-flex items-center rounded-lg border border-line bg-subtle p-1 gap-1 overflow-x-auto no-scrollbar max-w-full ${fw}`.trim();
      case 'underline':
      default:
        return `flex items-center gap-1 border-b border-line overflow-x-auto no-scrollbar ${fw}`.trim();
    }
  });

  constructor() {
    effect(() => {
      const list = this.tabs();
      if (list.length === 0) return;
      // Attend que tous les onglets projetés via @for aient reçu leur [id] dynamique.
      if (list.some(t => !t.id())) return;

      const currentId = this.activeTab();
      const match = list.find(t => t.id() === currentId && !t.disabled());
      if (!match) {
        const firstEnabled = list.find(t => !t.disabled());
        if (firstEnabled && firstEnabled.id() !== currentId) {
          this.activeTab.set(firstEnabled.id());
        }
      }
      queueMicrotask(() => this.updateScrollState());
    });

    effect(() => {
      const current = this.activeTab();
      const buttons = this.tabButtons();
      const idx = this.tabs().findIndex(t => t.id() === current);
      if (idx >= 0) {
        buttons[idx]?.nativeElement.scrollIntoView?.({
          behavior: 'smooth',
          inline: 'nearest',
          block: 'nearest',
        });
      }
    });

    afterNextRender(() => {
      this.updateScrollState();
      const el = this.tablistEl()?.nativeElement;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.updateScrollState());
      observer.observe(el);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected updateScrollState(): void {
    const el = this.tablistEl()?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 4);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  protected isTabActive(id: string): boolean {
    const resolved = this.activeTabComponent();
    return resolved?.id() === id;
  }

  protected selectTab(id: string, disabled: boolean): void {
    if (disabled || this.activeTab() === id) return;
    this.activeTab.set(id);
    this.tabChange.emit(id);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const list = this.tabs();
    const enabledIndexes = list
      .map((t, index) => (t.disabled() ? -1 : index))
      .filter(index => index >= 0);

    if (enabledIndexes.length === 0) return;

    const currentIndex = list.findIndex(t => this.isTabActive(t.id()));
    const enabledPos = Math.max(0, enabledIndexes.indexOf(currentIndex));

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = enabledIndexes[(enabledPos + 1) % enabledIndexes.length];
    } else if (event.key === 'ArrowLeft') {
      nextIndex = enabledIndexes[(enabledPos - 1 + enabledIndexes.length) % enabledIndexes.length];
    } else if (event.key === 'Home') {
      nextIndex = enabledIndexes[0];
    } else if (event.key === 'End') {
      nextIndex = enabledIndexes[enabledIndexes.length - 1];
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = list[nextIndex];
      this.selectTab(targetTab.id(), false);
      const btn = this.tabButtons()[nextIndex]?.nativeElement;
      btn?.focus();
    }
  }

  protected getTabClasses(active: boolean, disabled: boolean): string {
    const sizePad =
      this.size() === 'sm'
        ? 'min-h-[34px] @md:min-h-[38px] px-2.5 py-1 text-[11px] @md:px-3 @md:py-1.5 @md:text-xs'
        : 'min-h-[42px] px-3 py-2 text-xs @md:px-3.5 @md:text-sm';
    const flexItem = this.fullWidth() ? 'flex-1' : 'shrink-0';
    const state = disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer';

    switch (this.variant()) {
      case 'pills': {
        const tone = active
          ? 'bg-brand text-white border-brand shadow-ds-sm'
          : 'bg-surface text-ink-muted border-line hover:text-ink hover:border-line-strong';
        return `inline-flex items-center justify-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${sizePad} ${flexItem} ${state} ${tone}`;
      }
      case 'segmented': {
        const tone = active
          ? 'bg-surface text-ink shadow-ds-sm'
          : 'bg-transparent text-ink-muted hover:text-ink';
        return `inline-flex items-center justify-center gap-1.5 rounded-md border-0 font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${sizePad} ${flexItem} ${state} ${tone}`;
      }
      case 'underline':
      default: {
        const tone = active
          ? 'border-brand text-brand'
          : 'border-transparent text-ink-muted hover:text-ink hover:border-line-strong';
        return `inline-flex items-center justify-center gap-2 border-0 border-b-2 bg-transparent font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${sizePad} ${flexItem} ${state} ${tone}`;
      }
    }
  }

  protected getBadgeClasses(active: boolean): string {
    if (this.variant() === 'pills') {
      return active ? 'bg-white/20 text-white' : 'bg-subtle text-ink-muted';
    }
    return active ? 'bg-brand-soft text-brand' : 'bg-subtle text-ink-muted';
  }
}
