import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  input,
  model,
  OnDestroy,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideArrowUpDown,
  LucideCheckCheck,
  LucideChevronLeft,
  LucideChevronRight,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideX,
} from '@lucide/angular';
import {UiButtonDirective} from '../button/ui-button.directive';
import {UiCardComponent} from '../card/ui-card.component';
import {UiControlDirective} from '../form-field/ui-control.directive';
import {UiSkeletonComponent} from '../skeleton/ui-skeleton.component';
import {UiEmptyStateComponent} from '../states/ui-empty-state.component';
import {UiErrorStateComponent} from '../states/ui-error-state.component';
import {UiTableCellDirective, UiTableMobileCardDirective} from './ui-data-table.directives';

export type UiSortDirection = 'asc' | 'desc' | '';

export interface UiTableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  headerClass?: string;
  cellClass?: string;
}

export interface UiPaginationState {
  pageIndex: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/**
 * Unified responsive Data Table & Mobile Card List component.
 * Provides consistent sorting, row selection, bulk-actions bar, optional
 * integrated search and filter controls, pagination, skeleton loading,
 * empty state, and error recovery across all features.
 */
@Component({
  selector: 'app-ui-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    UiCardComponent,
    UiButtonDirective,
    UiControlDirective,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    LucideArrowUpDown,
    LucideArrowUp,
    LucideArrowDown,
    LucideCheckCheck,
    LucideSearch,
    LucideSlidersHorizontal,
    LucideX,
    LucideChevronLeft,
    LucideChevronRight,
  ],
  template: `
    <div class="@container flex flex-col gap-3">
      <!-- Optional Integrated Search & Filter Bar -->
      @if (searchable() || filterable() || showToolbar()) {
        <div
          class="flex flex-col gap-2.5 rounded-lg border border-line bg-surface p-3 shadow-ds-sm"
          role="region"
          aria-label="Recherche et filtres du tableau"
        >
          <div class="flex flex-col gap-2.5 @md:flex-row @md:flex-wrap @md:items-center">
            @if (searchable()) {
              <div class="relative min-w-0 flex-1 @md:min-w-[220px] @md:max-w-md">
                <svg
                  lucideSearch
                  [size]="16"
                  class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  appUiControl
                  type="text"
                  [value]="inputValue()"
                  (input)="onSearchInput($event)"
                  (keydown.enter)="onSearchEnter($event)"
                  [placeholder]="searchPlaceholder()"
                  [attr.aria-label]="searchAriaLabel()"
                  class="!pl-9 !pr-9"
                />
                @if (inputValue().length > 0) {
                  <button
                    type="button"
                    (click)="onClearSearch()"
                    aria-label="Effacer la recherche"
                    class="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-ink-muted transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
                  >
                    <svg lucideX [size]="14" />
                  </button>
                }
              </div>
            }

            <div class="hidden flex-wrap items-center gap-2 has-[>*]:flex">
              <ng-content select="[table-filters]" />
            </div>

            <div class="hidden flex-wrap items-center justify-end gap-2 w-full @md:w-auto has-[>*]:flex @md:ml-auto">
              @if (filterable()) {
                <button
                  type="button"
                  appUiButton
                  [variant]="filtersActive() || activeFilterCount() > 0 ? 'accent' : 'secondary'"
                  size="sm"
                  (click)="filterClick.emit()"
                >
                  <svg lucideSlidersHorizontal [size]="14" />
                  <span>{{ filterButtonLabel() }}</span>
                  @if (activeFilterCount() > 0) {
                    <span
                      class="inline-flex h-4 min-w-4 sm:h-5 sm:min-w-5 items-center justify-center rounded-full bg-brand px-1 sm:px-1.5 text-[10px] sm:text-[11px] font-bold text-white"
                    >
                      {{ activeFilterCount() }}
                    </span>
                  }
                </button>
              }
              <ng-content select="[table-toolbar-actions]" />
            </div>
          </div>

          <div class="hidden flex-wrap items-center gap-2 border-t border-line pt-2.5 has-[>*]:flex">
            <ng-content select="[table-active-filters]" />
          </div>
        </div>
      }

      <!-- Error State -->
      @if (error()) {
        <app-ui-error-state [message]="error()!" (retry)="retry.emit()" />
      } @else {
        <!-- ======================================================== -->
        <!-- DESKTOP TABLE VIEW (>= 768px)                            -->
        <!-- ======================================================== -->
        <div class="hidden @md:block">
          @if (loading() || hasItems()) {
            <app-ui-card padding="none">
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-line bg-subtle text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      @if (selectable()) {
                        <th class="w-11 py-3 pl-4 pr-2">
                          <input
                            type="checkbox"
                            class="h-4 w-4 rounded border-line-strong accent-teal-600 cursor-pointer"
                            [checked]="isAllSelected()"
                            (change)="toggleSelectAll.emit()"
                            aria-label="Sélectionner tous les éléments de la page"
                          />
                        </th>
                      }

                      @for (col of columns(); track col.key; let first = $first; let last = $last) {
                        <th
                          class="py-3 px-3 select-none"
                          [class.pl-4]="!selectable() && first"
                          [class.pr-4]="last"
                          [class.text-right]="col.align === 'right'"
                          [class.text-center]="col.align === 'center'"
                          [class.cursor-pointer]="col.sortable"
                          [class.hover:text-ink]="col.sortable"
                          [class.transition-colors]="col.sortable"
                          (click)="col.sortable ? sortChange.emit(col.key) : null"
                        >
                          @if (col.sortable) {
                            <span class="inline-flex items-center gap-1.5">
                              <span>{{ col.label }}</span>
                              @if (sortColumn() !== col.key) {
                                <svg lucideArrowUpDown [size]="13" class="text-ink-subtle" />
                              } @else if (sortDirection() === 'asc') {
                                <svg lucideArrowUp [size]="13" class="text-brand" />
                              } @else {
                                <svg lucideArrowDown [size]="13" class="text-brand" />
                              }
                            </span>
                          } @else {
                            <span>{{ col.label }}</span>
                          }
                        </th>
                      }
                    </tr>
                  </thead>

                  <tbody class="divide-y divide-line">
                    @if (loading()) {
                      @for (row of skeletonList(); track row) {
                        <tr>
                          @if (selectable()) {
                            <td class="py-3.5 pl-4 pr-2">
                              <app-ui-skeleton width="16px" height="16px" />
                            </td>
                          }
                          @for (col of columns(); track col.key; let first = $first; let last = $last) {
                            <td
                              class="py-3.5 px-3"
                              [class.pl-4]="!selectable() && first"
                              [class.pr-4]="last"
                            >
                              <app-ui-skeleton width="80%" height="14px" />
                            </td>
                          }
                        </tr>
                      }
                    }

                    @if (!loading() && hasItems()) {
                      @for (item of items()!; track getItemId(item, $index)) {
                        @let itemId = getItemId(item, $index);
                        @let selected = isSelected(itemId);
                        <tr
                          (click)="clickableRows() ? rowClick.emit(item) : null"
                          class="transition-colors"
                          [class.cursor-pointer]="clickableRows()"
                          [class.hover:bg-subtle/60]="clickableRows()"
                          [class.bg-brand-soft/60]="selected"
                        >
                          @if (selectable()) {
                            <td class="py-3 pl-4 pr-2" (click)="$event.stopPropagation()">
                              <input
                                type="checkbox"
                                class="h-4 w-4 rounded border-line-strong accent-teal-600 cursor-pointer"
                                [checked]="selected"
                                (change)="toggleRowSelect.emit(itemId)"
                                aria-label="Sélectionner la ligne"
                              />
                            </td>
                          }

                          @for (col of columns(); track col.key; let first = $first; let last = $last) {
                            <td
                              class="py-3 px-3 align-middle"
                              [class.pl-4]="!selectable() && first"
                              [class.pr-4]="last"
                              [class.text-right]="col.align === 'right'"
                              [class.text-center]="col.align === 'center'"
                            >
                              @if (cellTemplateMap()[col.key]; as cellTpl) {
                                <ng-container
                                  [ngTemplateOutlet]="cellTpl"
                                  [ngTemplateOutletContext]="{
                                    $implicit: item,
                                    row: item,
                                    selected: selected,
                                    index: $index
                                  }"
                                />
                              } @else {
                                <span class="text-sm text-ink">{{ getCellValue(item, col.key) }}</span>
                              }
                            </td>
                          }
                        </tr>
                      }
                    }
                  </tbody>
                </table>
              </div>
            </app-ui-card>
          }
        </div>

        <!-- ======================================================== -->
        <!-- MOBILE CARDS VIEW (< 768px)                              -->
        <!-- ======================================================== -->
        <div class="@md:hidden flex flex-col gap-3">
          @if (!loading() && hasItems() && (selectable() || sortableColumns().length > 0)) {
            <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border border-line bg-surface">
              @if (selectable()) {
                <label class="inline-flex items-center gap-2.5 min-h-[44px] text-xs font-semibold text-ink cursor-pointer m-0">
                  <input
                    type="checkbox"
                    class="h-5 w-5 rounded border-line-strong accent-teal-600 cursor-pointer shrink-0"
                    [checked]="isAllSelected()"
                    (change)="toggleSelectAll.emit()"
                  />
                  <span>Tout ({{ items()?.length || 0 }})</span>
                </label>
              } @else {
                <span class="text-xs font-mono text-ink-muted">{{ items()?.length || 0 }} affiché(s)</span>
              }

              @if (sortableColumns().length > 0) {
                <div class="flex items-center gap-1.5 ml-auto">
                  <label [for]="'uiTableMobileSort-' + uid" class="sr-only">Trier par</label>
                  <select
                    [id]="'uiTableMobileSort-' + uid"
                    appUiControl
                    size="sm"
                    [value]="sortColumn() ?? ''"
                    (change)="onMobileSortSelect($event)"
                    class="!w-auto max-w-[170px]"
                  >
                    <option value="">Trier par…</option>
                    @for (col of sortableColumns(); track col.key) {
                      <option [value]="col.key">{{ col.label }}</option>
                    }
                  </select>
                  @if (sortColumn(); as activeSort) {
                    <button
                      type="button"
                      appUiButton
                      variant="secondary"
                      size="icon"
                      (click)="sortChange.emit(activeSort)"
                      [attr.aria-label]="sortDirection() === 'desc' ? 'Ordre décroissant — inverser le tri' : 'Ordre croissant — inverser le tri'"
                      [title]="sortDirection() === 'desc' ? 'Inverser vers croissant' : 'Inverser vers décroissant'"
                    >
                      @if (sortDirection() === 'desc') {
                        <svg lucideArrowDown [size]="15" />
                      } @else if (sortDirection() === 'asc') {
                        <svg lucideArrowUp [size]="15" />
                      } @else {
                        <svg lucideArrowUpDown [size]="15" />
                      }
                    </button>
                  }
                </div>
              }
            </div>
          }

          @if (loading()) {
            <div class="flex flex-col gap-3">
              @for (s of [1, 2, 3, 4]; track s) {
                <app-ui-card padding="sm">
                  <div class="flex items-center gap-3 mb-3">
                    <app-ui-skeleton variant="circle" width="40px" height="40px" />
                    <div class="flex-1"><app-ui-skeleton variant="text" [lines]="2" /></div>
                  </div>
                  <app-ui-skeleton variant="text" [lines]="2" />
                </app-ui-card>
              }
            </div>
          }

          @if (!loading() && hasItems()) {
            <div class="flex flex-col gap-3">
              @for (item of items()!; track getItemId(item, $index)) {
                @let itemId = getItemId(item, $index);
                @let selected = isSelected(itemId);
                <app-ui-card
                  [interactive]="clickableRows()"
                  padding="sm"
                  (click)="clickableRows() ? rowClick.emit(item) : null"
                >
                  @if (mobileCardDirective(); as cardDir) {
                    <ng-container
                      [ngTemplateOutlet]="cardDir.template"
                      [ngTemplateOutletContext]="{
                        $implicit: item,
                        row: item,
                        selected: selected,
                        index: $index
                      }"
                    />
                  } @else {
                    <!-- Rendu mobile automatique générique si aucun template mobile spécifique -->
                    <div class="flex flex-col gap-2">
                      @for (col of columns(); track col.key; let first = $first) {
                        <div class="flex items-center justify-between gap-2 text-xs" [class.pb-2]="first" [class.border-b]="first" [class.border-line]="first">
                          @if (!first) {
                            <span class="text-ink-muted font-medium shrink-0">{{ col.label }}</span>
                          }
                          <div class="min-w-0" [class.font-display]="first" [class.font-bold]="first" [class.text-sm]="first">
                            @if (cellTemplateMap()[col.key]; as cellTpl) {
                              <ng-container
                                [ngTemplateOutlet]="cellTpl"
                                [ngTemplateOutletContext]="{
                                  $implicit: item,
                                  row: item,
                                  selected: selected,
                                  index: $index
                                }"
                              />
                            } @else {
                              <span class="text-ink truncate">{{ getCellValue(item, col.key) }}</span>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  }
                </app-ui-card>
              }
            </div>
          }
        </div>

        <!-- ======================================================== -->
        <!-- EMPTY STATE                                              -->
        <!-- ======================================================== -->
        @if (!loading() && !hasItems()) {
          <app-ui-empty-state [title]="emptyTitle()" [description]="emptyDescription()">
            <div actions>
              <ng-content select="[empty-actions]" />
            </div>
          </app-ui-empty-state>
        }

        <!-- ======================================================== -->
        <!-- FLOATING BULK SELECTION BAR                              -->
        <!-- ======================================================== -->
        @if (selectable() && selectedIds().length > 0) {
          <div class="fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] lg:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[780px] rounded-xl bg-teal-900 text-white border border-teal-700/80 shadow-ds-lg px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div class="flex items-center gap-2.5">
              <span class="h-7 w-7 rounded-full bg-gold-500 text-teal-950 inline-flex items-center justify-center shrink-0">
                <svg lucideCheckCheck [size]="15" />
              </span>
              <span class="text-xs font-medium">
                <strong class="font-bold">{{ selectedIds().length }}</strong> élément(s) sélectionné(s)
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <ng-content select="[bulk-actions]" />
              <button
                type="button"
                (click)="clearSelection.emit()"
                class="aemud-touch-target h-9 w-9 sm:h-8 sm:w-8 rounded-md border-0 bg-white/10 text-white hover:bg-white/20 inline-flex items-center justify-center cursor-pointer ml-auto sm:ml-1"
                title="Désélectionner tout"
                aria-label="Désélectionner tout"
              >
                <svg lucideX [size]="15" />
              </button>
            </div>
          </div>
        }

        <!-- ======================================================== -->
        <!-- UNIFIED PAGINATION BAR                                   -->
        <!-- ======================================================== -->
        @if (pagination(); as pag) {
          <div class="rounded-lg border border-line bg-surface px-4 py-3 flex flex-col @md:flex-row @md:items-center @md:justify-between gap-3 text-xs text-ink-muted">
            <div class="flex flex-wrap items-center gap-3">
              @if (displayRange(); as range) {
                <span>
                  Affichage de <strong class="text-ink">{{ range.from }}</strong> à
                  <strong class="text-ink">{{ range.to }}</strong> sur
                  <strong class="text-ink">{{ pag.totalItems }}</strong> {{ itemLabel() }}
                </span>
              }
              <div class="inline-flex items-center gap-1.5">
                <label [for]="'uiTablePageSize-' + uid" class="m-0">Par page :</label>
                <select
                  [id]="'uiTablePageSize-' + uid"
                  appUiControl
                  size="sm"
                  [value]="pag.pageSize"
                  (change)="onPageSizeSelect($event)"
                  class="!w-auto font-semibold"
                >
                  @for (size of pageSizes(); track size) {
                    <option [value]="size">{{ size }}</option>
                  }
                </select>
              </div>
            </div>

            @if (pag.totalPages > 1) {
              <div class="flex items-center justify-between @md:justify-end gap-2">
                <button
                  type="button"
                  appUiButton
                  variant="secondary"
                  size="sm"
                  class="aemud-touch-target min-w-[44px]"
                  (click)="pageChange.emit(pag.pageIndex - 1)"
                  [disabled]="pag.pageIndex <= 1"
                  title="Page précédente"
                  aria-label="Page précédente"
                >
                  <svg lucideChevronLeft [size]="15" />
                </button>
                <span class="font-mono font-semibold text-ink px-2">
                  Page {{ pag.pageIndex }} / {{ pag.totalPages }}
                </span>
                <button
                  type="button"
                  appUiButton
                  variant="secondary"
                  size="sm"
                  class="aemud-touch-target min-w-[44px]"
                  (click)="pageChange.emit(pag.pageIndex + 1)"
                  [disabled]="pag.pageIndex >= pag.totalPages"
                  title="Page suivante"
                  aria-label="Page suivante"
                >
                  <svg lucideChevronRight [size]="15" />
                </button>
              </div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class UiDataTableComponent<T = Record<string, unknown>> implements OnDestroy {
  readonly items = input<readonly T[] | null>([]);
  readonly columns = input.required<readonly UiTableColumn[]>();
  readonly loading = input<boolean | null>(false);
  readonly error = input<string | null>(null);
  readonly selectable = input<boolean>(false);
  readonly selectedIds = input<readonly string[]>([]);
  readonly clickableRows = input<boolean>(true);
  readonly sortColumn = input<string | null>(null);
  readonly sortDirection = input<UiSortDirection | null>(null);
  readonly pagination = input<UiPaginationState | null>(null);
  readonly pageSizes = input<readonly number[]>([10, 25, 50, 100]);
  readonly itemLabel = input<string>('éléments');
  readonly emptyTitle = input<string>('Aucun élément trouvé');
  readonly emptyDescription = input<string>('Aucune donnée ne correspond à vos critères.');
  readonly skeletonRows = input<number>(6);
  readonly idSelector = input<(item: T) => string>(item => String((item as { id?: unknown }).id ?? ''));

  readonly searchable = input<boolean>(false);
  readonly searchQuery = model<string>('');
  readonly searchPlaceholder = input<string>('Rechercher...');
  readonly searchAriaLabel = input<string>('Rechercher dans le tableau');
  readonly searchDebounceMs = input<number>(0);

  readonly filterable = input<boolean>(false);
  readonly filterButtonLabel = input<string>('Filtres');
  readonly activeFilterCount = input<number>(0);
  readonly filtersActive = input<boolean>(false);
  readonly showToolbar = input<boolean>(false);

  readonly rowClick = output<T>();
  readonly sortChange = output<string>();
  readonly toggleSelectAll = output<void>();
  readonly toggleRowSelect = output<string>();
  readonly clearSelection = output<void>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();
  readonly retry = output<void>();
  readonly searchChange = output<string>();
  readonly searchSubmit = output<string>();
  readonly searchClear = output<void>();
  readonly filterClick = output<void>();

  private static nextId = 0;
  protected readonly uid = UiDataTableComponent.nextId++;

  protected readonly inputValue = signal<string>('');
  private lastSyncedQuery = '';
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const external = this.searchQuery() ?? '';
      if (external !== this.lastSyncedQuery) {
        this.clearSearchTimer();
        this.lastSyncedQuery = external;
        this.inputValue.set(external);
      }
    });
  }

  ngOnDestroy(): void {
    this.clearSearchTimer();
  }

  protected onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.inputValue.set(value);
    const delay = Math.max(0, this.searchDebounceMs());
    this.clearSearchTimer();
    if (delay === 0) {
      this.commitSearch(value);
      return;
    }
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      this.commitSearch(value);
    }, delay);
  }

  protected onClearSearch(): void {
    this.clearSearchTimer();
    this.inputValue.set('');
    this.lastSyncedQuery = '';
    this.searchQuery.set('');
    this.searchChange.emit('');
    this.searchClear.emit();
  }

  protected onSearchEnter(event: Event): void {
    event.preventDefault();
    this.clearSearchTimer();
    const value = this.inputValue();
    this.lastSyncedQuery = value;
    this.searchQuery.set(value);
    this.searchSubmit.emit(value);
  }

  private commitSearch(value: string): void {
    this.lastSyncedQuery = value;
    this.searchQuery.set(value);
    this.searchChange.emit(value);
  }

  private clearSearchTimer(): void {
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
  }

  protected readonly cellDirectives = contentChildren(UiTableCellDirective);
  protected readonly mobileCardDirective = contentChild(UiTableMobileCardDirective);

  protected readonly cellTemplateMap = computed<Record<string, TemplateRef<unknown>>>(() => {
    const map: Record<string, TemplateRef<unknown>> = {};
    for (const dir of this.cellDirectives()) {
      map[dir.columnKey()] = dir.template;
    }
    return map;
  });

  protected readonly sortableColumns = computed(() =>
    this.columns().filter(col => col.sortable)
  );

  protected readonly skeletonList = computed(() =>
    Array.from({ length: Math.max(1, this.skeletonRows()) }, (_, i) => i)
  );

  protected readonly hasItems = computed(() => {
    const list = this.items();
    return Array.isArray(list) && list.length > 0;
  });

  protected readonly isAllSelected = computed(() => {
    const list = this.items();
    const ids = this.selectedIds();
    if (!list || list.length === 0) return false;
    return list.every((item, index) => ids.includes(this.getItemId(item, index)));
  });

  protected readonly displayRange = computed(() => {
    const pag = this.pagination();
    if (!pag) return null;
    const from = pag.totalItems > 0 ? (pag.pageIndex - 1) * pag.pageSize + 1 : 0;
    const to = Math.min(pag.pageIndex * pag.pageSize, pag.totalItems);
    return { from, to };
  });

  protected getItemId(item: T, index: number): string {
    const id = this.idSelector()(item);
    return id || String(index);
  }

  protected isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  protected getCellValue(item: T, key: string): string {
    const parts = key.split('.');
    let current: unknown = item;
    for (const part of parts) {
      if (current && typeof current === 'object' && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return '—';
      }
    }
    return current === null || current === undefined || current === '' ? '—' : String(current);
  }

  protected onMobileSortSelect(event: Event): void {
    const key = (event.target as HTMLSelectElement).value;
    if (key) {
      this.sortChange.emit(key);
    }
  }

  protected onPageSizeSelect(event: Event): void {
    const value = parseInt((event.target as HTMLSelectElement).value, 10);
    if (!isNaN(value)) {
      this.pageSizeChange.emit(value);
    }
  }
}
