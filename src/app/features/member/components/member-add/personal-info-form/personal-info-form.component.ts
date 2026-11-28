import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, forwardRef, inject } from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormBuilder,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { SessionService } from '../../../../../core/services/session.service';
import { UiControlDirective, UiFormFieldComponent } from '../../../../../shared/ui';

@Component({
  selector: 'app-personal-info-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective],
  templateUrl: './personal-info-form.component.html',
  styleUrls: ['./personal-info-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PersonalInfoFormComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => PersonalInfoFormComponent),
      multi: true,
    },
  ],
})
export class PersonalInfoFormComponent implements ControlValueAccessor, OnInit, OnDestroy, Validator {
  private readonly fb = inject(FormBuilder);
  private readonly sessionService = inject(SessionService);
  private sub?: Subscription;

  personalInfoForm!: FormGroup;
  private onTouched?: () => void;

  ngOnInit(): void {
    const restricted = this.sessionService.getRestrictedSection();
    this.personalInfoForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      firstname: ['', [Validators.required, Validators.minLength(3)]],
      nationality: ['', [Validators.required, Validators.minLength(3)]],
      gender: [{ value: restricted === 'FEMININE' ? 'FEMME' : restricted === 'MASCULINE' ? 'HOMME' : '', disabled: !!restricted }, Validators.required],
      birthday: ['', Validators.required],
      maritalStatus: ['', Validators.required],
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(controlName: string): string | null {
    const ctrl = this.personalInfoForm?.get(controlName);
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) {
      return `Minimum ${ctrl.getError('minlength')?.requiredLength ?? 3} caractères requis.`;
    }
    return 'Valeur invalide.';
  }

  writeValue(val: Record<string, unknown> | null): void {
    if (val && this.personalInfoForm) {
      this.personalInfoForm.patchValue(val, { emitEvent: false });
    }
  }

  registerOnChange(fn: (val: Record<string, unknown>) => void): void {
    this.sub?.unsubscribe();
    this.sub = this.personalInfoForm.valueChanges.subscribe(() => fn(this.personalInfoForm.getRawValue()));
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  markTouched(): void {
    this.onTouched?.();
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.personalInfoForm.disable();
    } else {
      this.personalInfoForm.enable();
    }
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.personalInfoForm?.valid ? null : { invalid: true };
  }
}
