import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Input,
  computed,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideChevronDown, LucideSearch, LucideX } from '@lucide/angular';

/**
 * Multi-selection searchable dropdown compatible with Angular Forms (`ControlValueAccessor`)
 * and themed with Design System semantic tokens.
 */
@Component({
  selector: 'app-custom-multiselect',
  templateUrl: './custom-multiselect.component.html',
  styleUrls: ['./custom-multiselect.component.scss'],
  imports: [FormsModule, LucideChevronDown, LucideSearch, LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomMultiselectComponent),
      multi: true,
    },
  ],
})
export class CustomMultiselectComponent implements ControlValueAccessor {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input() displayField = 'name';
  @Input() valueField = 'id';
  @Input() placeholder = 'Sélectionner...';

  private readonly itemsSignal = signal<readonly unknown[]>([]);
  private readonly valueSignal = signal<string[]>([]);

  readonly searchTerm = signal<string>('');
  readonly isOpen = signal<boolean>(false);
  readonly isDisabled = signal<boolean>(false);

  @Input()
  get items(): readonly unknown[] | null {
    return this.itemsSignal();
  }

  set items(val: readonly unknown[] | null) {
    this.itemsSignal.set(val ?? []);
  }

  readonly selectedItems = computed(() => {
    const valSet = new Set(this.valueSignal());
    return this.itemsSignal().filter(item => valSet.has(this.readProp(item, this.valueField)));
  });

  readonly filteredItems = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const list = this.itemsSignal();
    if (!term) return list;
    return list.filter(item =>
      this.readProp(item, this.displayField).toLowerCase().includes(term)
    );
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target as Node) && this.isOpen()) {
      this.closeDropdown();
    }
  }

  @HostListener('keydown.escape')
  onEscapeKey(): void {
    this.closeDropdown();
  }

  writeValue(value: string[] | null): void {
    this.valueSignal.set(Array.isArray(value) ? value : []);
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  toggleDropdown(): void {
    if (this.isDisabled()) return;
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.searchTerm.set('');
    } else {
      this.onTouched?.();
    }
  }

  closeDropdown(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.onTouched?.();
  }

  onItemToggle(item: unknown): void {
    if (this.isDisabled()) return;
    const itemVal = this.readProp(item, this.valueField);
    const current = this.valueSignal();
    const next = current.includes(itemVal)
      ? current.filter(v => v !== itemVal)
      : [...current, itemVal];
    this.valueSignal.set(next);
    this.onChange?.(next);
  }

  isSelected(item: unknown): boolean {
    return this.valueSignal().includes(this.readProp(item, this.valueField));
  }

  removePill(item: unknown, event: Event): void {
    if (this.isDisabled()) return;
    event.stopPropagation();
    this.onItemToggle(item);
  }

  readProp(item: unknown, field: string): string {
    if (!item || typeof item !== 'object') return '';
    const record = item as Record<string, unknown>;
    const val = record[field];
    return val === null || val === undefined ? '' : String(val);
  }

  private onChange?: (value: string[]) => void;
  private onTouched?: () => void;
}
