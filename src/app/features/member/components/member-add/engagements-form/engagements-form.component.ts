import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, forwardRef, inject } from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormBuilder,
  FormGroup,
  FormsModule,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { BourseModel } from '../../../../../core/models/bourse.model';
import { Club, Commission } from '../../../../../core/models/member-data.model';
import { CustomMultiselectComponent } from '../../../../../shared/components/custom-multiselect/custom-multiselect.component';
import { UiControlDirective, UiFormFieldComponent } from '../../../../../shared/ui';

@Component({
  selector: 'app-engagements-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, FormsModule, CustomMultiselectComponent, UiFormFieldComponent, UiControlDirective],
  templateUrl: './engagements-form.component.html',
  styleUrls: ['./engagements-form.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EngagementsFormComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => EngagementsFormComponent),
      multi: true,
    },
  ],
})
export class EngagementsFormComponent implements ControlValueAccessor, OnInit, OnDestroy, Validator {
  private readonly fb = inject(FormBuilder);
  private sub?: Subscription;
  private onTouched?: () => void;

  @Input() bourses: BourseModel[] = [];
  @Input() clubs: Club[] = [];
  @Input() commissions: Commission[] = [];

  engagementsForm!: FormGroup;

  ngOnInit(): void {
    this.engagementsForm = this.fb.group({
      bourse: [null, Validators.required],
      clubs: [[], Validators.required],
      commissions: [[], Validators.required],
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getError(ctrlName: string): string | null {
    const ctrl = this.engagementsForm?.get(ctrlName);
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    return 'Ce champ est requis.';
  }

  markTouched(): void {
    this.onTouched?.();
  }

  writeValue(val: Record<string, unknown> | null): void {
    if (val && this.engagementsForm) {
      this.engagementsForm.patchValue(val, { emitEvent: false });
    }
  }

  registerOnChange(fn: (val: Record<string, unknown>) => void): void {
    this.sub?.unsubscribe();
    this.sub = this.engagementsForm.valueChanges.subscribe(fn);
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.engagementsForm.disable();
    } else {
      this.engagementsForm.enable();
    }
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.engagementsForm?.valid ? null : { invalid: true };
  }
}
