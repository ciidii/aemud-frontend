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
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {UiControlDirective, UiFormFieldComponent, UiSectionComponent} from '../../../../../shared/ui';

@Component({
  selector: 'app-academic-info-form',
  imports: [ReactiveFormsModule, UiSectionComponent, UiFormFieldComponent, UiControlDirective],
  templateUrl: './academic-info-form.component.html',
  styleUrls: ['./academic-info-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AcademicInfoFormComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => AcademicInfoFormComponent),
      multi: true,
    },
  ],
})
export class AcademicInfoFormComponent implements ControlValueAccessor, OnInit, OnDestroy, Validator {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private sub?: Subscription;

  academicInfoForm!: FormGroup;
  private onTouched?: () => void;

  ngOnInit(): void {
    this.academicInfoForm = this.fb.group({
      institutionName: ['', [Validators.required, Validators.minLength(3)]],
      studiesDomain: ['', [Validators.required, Validators.minLength(3)]],
      studiesLevel: ['', [Validators.required, Validators.minLength(3)]],
      bacSeries: ['', [Validators.required, Validators.minLength(3)]],
      bacMention: ['', [Validators.required, Validators.minLength(3)]],
      yearOfBac: ['', Validators.required],
      legacyInstitution: ['', Validators.minLength(3)],
      aemudCourses: ['', Validators.minLength(3)],
      otherCourses: ['', Validators.minLength(3)],
      participatedActivity: ['', Validators.minLength(3)],
      politicOrganisation: ['', Validators.minLength(3)],
    });

    this.academicInfoForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(controlName: string): string | null {
    const ctrl = this.academicInfoForm?.get(controlName);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl);
  }

  markAllAsTouched(): void {
    this.academicInfoForm?.markAllAsTouched();
    this.cdr.markForCheck();
  }

  writeValue(val: Record<string, unknown> | null): void {
    if (val && this.academicInfoForm) {
      this.academicInfoForm.patchValue(val, { emitEvent: false });
    }
  }

  registerOnChange(fn: (val: Record<string, unknown>) => void): void {
    this.sub?.unsubscribe();
    this.sub = this.academicInfoForm.valueChanges.subscribe(fn);
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  markTouched(): void {
    this.onTouched?.();
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.academicInfoForm.disable();
    } else {
      this.academicInfoForm.enable();
    }
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.academicInfoForm?.valid ? null : { invalid: true };
  }
}
