import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {LucideCheck, LucideCheckCircle2} from '@lucide/angular';
import {Subscription} from 'rxjs';
import {FieldOption, FormFieldDefinition} from '../../../../core/models/form-schema.model';
import {normalizePhoneToE164} from '../../../../core/utils/phone.utils';
import {getControlError, hasControlError} from '../../../../core/utils/form-error.utils';
import {
  UiChoiceCardComponent,
  UiControlDirective,
  UiControlState,
  UiFormFieldComponent,
  UiSwitchComponent,
} from '../../../ui';

@Component({
  selector: 'app-dynamic-field',
  imports: [
    ReactiveFormsModule,
    UiFormFieldComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiChoiceCardComponent,
    LucideCheck,
    LucideCheckCircle2,
  ],
  templateUrl: './dynamic-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./dynamic-field.component.scss'],
})
export class DynamicFieldComponent implements OnInit, OnChanges, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() field!: FormFieldDefinition;
  @Input() formGroup!: FormGroup;

  private statusSub?: Subscription;

  ngOnInit(): void {
    this.bindStatusListener();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formGroup'] || changes['field']) {
      this.bindStatusListener();
    }
  }

  ngOnDestroy(): void {
    this.statusSub?.unsubscribe();
  }

  private bindStatusListener(): void {
    this.statusSub?.unsubscribe();
    const ctrl = this.control;
    if (ctrl) {
      this.statusSub = ctrl.events.subscribe(() => {
        this.cdr.markForCheck();
      });
    }
  }

  get displayOptions(): FieldOption[] {
    if (this.field.resolvedOptions && this.field.resolvedOptions.length > 0) {
      return this.field.resolvedOptions;
    }
    return (this.field.options || []).map(opt => ({ value: opt, label: opt }));
  }

  get control(): FormControl {
    return this.formGroup.get(this.field.key) as FormControl;
  }

  get isFieldRequired(): boolean {
    return this.field.isRequired ?? this.field.required ?? false;
  }

  get isPhoneField(): boolean {
    return this.field.key === 'numberPhone' || this.field.key === 'phoneNumber';
  }

  get isEmailField(): boolean {
    return this.field.key === 'email';
  }

  get isAvailabilityField(): boolean {
    return this.isPhoneField || this.isEmailField;
  }

  get inputType(): string {
    if (this.isPhoneField) return 'tel';
    if (this.isEmailField) return 'email';
    return 'text';
  }

  get isPending(): boolean {
    return Boolean(this.control?.pending);
  }

  get isInvalid(): boolean {
    return hasControlError(this.control);
  }

  get isAvailableVerified(): boolean {
    if (!this.isAvailabilityField || !this.control) return false;
    const raw = typeof this.control.value === 'string' ? this.control.value.trim() : '';
    return Boolean(
      raw.length > 0 && !this.control.pending && this.control.valid && (this.control.dirty || this.control.touched)
    );
  }

  get controlState(): UiControlState {
    if (this.isPending) return 'pending';
    if (this.isInvalid) return 'invalid';
    if (this.isAvailableVerified) return 'valid';
    return 'default';
  }

  onTextBlur(): void {
    if (!this.control || typeof this.control.value !== 'string') return;
    if (this.isPhoneField) {
      const normalized = normalizePhoneToE164(this.control.value);
      if (normalized && normalized !== this.control.value) {
        this.control.setValue(normalized, { emitEvent: true });
      }
    } else if (this.isEmailField) {
      const trimmed = this.control.value.trim();
      if (trimmed !== this.control.value) {
        this.control.setValue(trimmed, { emitEvent: true });
      }
    }
  }

  selectRadioOption(val: string): void {
    this.control.setValue(val);
    this.control.markAsDirty();
    this.control.markAsTouched();
  }

  get errorMessage(): string {
    if (!this.control || !this.control.errors) return '';

    const message = getControlError(this.control, {
      label: this.field.label,
      patternMessage:
        this.field.validation?.customErrorMessage ||
        `Veuillez respecter le format attendu pour "${this.field.label}".`,
    });

    if (
      message === 'Valeur invalide.' &&
      this.field.validation?.customErrorMessage
    ) {
      return this.field.validation.customErrorMessage;
    }

    return message;
  }

  isMultiSelectOptionSelected(option: string): boolean {
    const currentValues: string[] = this.control?.value || [];
    return currentValues.includes(option);
  }

  toggleMultiSelectOption(option: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const currentValues: string[] = [...(this.control?.value || [])];

    if (isChecked && !currentValues.includes(option)) {
      currentValues.push(option);
    } else if (!isChecked && currentValues.includes(option)) {
      const index = currentValues.indexOf(option);
      currentValues.splice(index, 1);
    }

    this.control.setValue(currentValues);
    this.control.markAsDirty();
    this.control.markAsTouched();
  }
}
