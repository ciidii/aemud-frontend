import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  forwardRef,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  ControlValueAccessor,
  FormArray,
  FormBuilder,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import {LucidePlus, LucideTrash2} from '@lucide/angular';
import {Subscription} from 'rxjs';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {phoneValidator} from '../../../../../core/utils/phone.utils';
import {
  UiButtonDirective,
  UiControlDirective,
  UiFormFieldComponent,
  UiSectionComponent
} from '../../../../../shared/ui';

@Component({
  selector: 'app-contact-info-form',
  imports: [
    ReactiveFormsModule,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    LucidePlus,
    LucideTrash2,
  ],
  templateUrl: './contact-info-form.component.html',
  styleUrls: ['./contact-info-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ContactInfoFormComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ContactInfoFormComponent),
      multi: true,
    },
  ],
})
export class ContactInfoFormComponent implements ControlValueAccessor, OnInit, OnDestroy, Validator {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private sub?: Subscription;

  contactInfoForm!: FormGroup;
  private onTouched?: () => void;

  get personToCalls(): FormArray<FormGroup> {
    return this.contactInfoForm.get('personToCalls') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    this.contactInfoForm = this.fb.group({
      numberPhone: ['', [Validators.required, phoneValidator()]],
      email: ['', [Validators.required, Validators.email]],
      addressInDakar: ['', Validators.required],
      addressOnCampus: [''],
      personToCalls: this.fb.array([]),
    });

    this.contactInfoForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(ctrl: AbstractControl | null): string | null {
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl);
  }

  markAllAsTouched(): void {
    this.contactInfoForm?.markAllAsTouched();
    this.cdr.markForCheck();
  }

  addPersonToCall(): void {
    this.personToCalls.push(this.newPersonToCall());
  }

  removePersonToCall(index: number): void {
    this.personToCalls.removeAt(index);
  }

  writeValue(val: { personToCalls?: Record<string, unknown>[] } | null): void {
    if (val && this.contactInfoForm) {
      this.contactInfoForm.patchValue(val, { emitEvent: false });
      this.personToCalls.clear();
      (val.personToCalls ?? []).forEach(person => {
        this.personToCalls.push(this.newPersonToCall(person));
      });
    }
  }

  registerOnChange(fn: (val: Record<string, unknown>) => void): void {
    this.sub?.unsubscribe();
    this.sub = this.contactInfoForm.valueChanges.subscribe(fn);
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  markTouched(): void {
    this.onTouched?.();
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.contactInfoForm.disable();
    } else {
      this.contactInfoForm.enable();
    }
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.contactInfoForm?.valid ? null : { invalid: true };
  }

  private newPersonToCall(data?: Record<string, unknown>): FormGroup {
    return this.fb.group({
      lastname: [String(data?.['lastname'] ?? ''), [Validators.required, Validators.minLength(2)]],
      firstname: [String(data?.['firstname'] ?? ''), [Validators.required, Validators.minLength(2)]],
      requiredNumberPhone: [String(data?.['requiredNumberPhone'] ?? ''), [Validators.required, phoneValidator()]],
      optionalNumberPhone: [String(data?.['optionalNumberPhone'] ?? '')],
      relationship: [String(data?.['relationship'] ?? ''), [Validators.required, Validators.minLength(2)]],
    });
  }
}
