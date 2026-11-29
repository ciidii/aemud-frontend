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
  FormBuilder,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import {Subscription} from 'rxjs';
import {SessionService} from '../../../../../core/services/session.service';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {UiControlDirective, UiFormFieldComponent} from '../../../../../shared/ui';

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
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sessionService = inject(SessionService);
  private sub?: Subscription;

  personalInfoForm!: FormGroup;
  private onTouched?: () => void;

  ngOnInit(): void {
    const restricted = this.sessionService.getRestrictedSection();
    this.personalInfoForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      firstname: ['', [Validators.required, Validators.minLength(2)]],
      nationality: ['', [Validators.required, Validators.minLength(3)]],
      gender: [
        {
          value: restricted === 'FEMININE' ? 'FEMALE' : restricted === 'MASCULINE' ? 'MALE' : '',
          disabled: !!restricted,
        },
        Validators.required,
      ],
      birthday: ['', Validators.required],
      maritalStatus: ['', Validators.required],
    });

    this.personalInfoForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(controlName: string): string | null {
    const ctrl = this.personalInfoForm?.get(controlName);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl);
  }

  markAllAsTouched(): void {
    this.personalInfoForm?.markAllAsTouched();
    this.cdr.markForCheck();
  }

  writeValue(val: Record<string, unknown> | null): void {
    if (val && this.personalInfoForm) {
      const normalized = { ...val };
      if (typeof normalized['gender'] === 'string') {
        const g = normalized['gender'].trim().toUpperCase();
        if (g === 'HOMME' || g === 'M' || g === 'MALE') normalized['gender'] = 'MALE';
        else if (g === 'FEMME' || g === 'F' || g === 'FEMALE') normalized['gender'] = 'FEMALE';
      }
      if (Array.isArray(normalized['birthday']) && normalized['birthday'].length >= 3) {
        const [y, mon, d] = normalized['birthday'] as number[];
        normalized['birthday'] = `${y}-${String(mon).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      this.personalInfoForm.patchValue(normalized, { emitEvent: false });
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
