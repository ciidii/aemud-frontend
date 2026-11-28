import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, forwardRef, inject } from '@angular/core';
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
import { LucidePlus, LucideTrash2 } from '@lucide/angular';
import { Subscription } from 'rxjs';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent, UiSectionComponent } from '../../../../../shared/ui';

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
  private sub?: Subscription;

  contactInfoForm!: FormGroup;
  private onTouched?: () => void;

  get personToCalls(): FormArray<FormGroup> {
    return this.contactInfoForm.get('personToCalls') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    this.contactInfoForm = this.fb.group({
      numberPhone: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      addressInDakar: ['', Validators.required],
      addressOnCampus: [''],
      personToCalls: this.fb.array([]),
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(ctrl: AbstractControl | null): string | null {
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('email')) return 'Adresse e-mail invalide.';
    if (ctrl.hasError('minlength')) {
      return `Minimum ${ctrl.getError('minlength')?.requiredLength ?? 3} caractères requis.`;
    }
    return 'Valeur invalide.';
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
        this.personToCalls.push(this.fb.group(person));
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

  private newPersonToCall(): FormGroup {
    return this.fb.group({
      lastname: ['', [Validators.required, Validators.minLength(3)]],
      firstname: ['', [Validators.required, Validators.minLength(3)]],
      requiredNumberPhone: ['', [Validators.required, Validators.minLength(3)]],
      optionalNumberPhone: [''],
      relationship: ['', [Validators.required, Validators.minLength(3)]],
    });
  }
}
