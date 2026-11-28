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
import { ArabicProficiency, CORAN_LEVEL } from '../../../../../core/models/member-data.model';
import {
  UiButtonDirective,
  UiChoiceCardComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiSectionComponent,
} from '../../../../../shared/ui';

@Component({
  selector: 'app-religious-knowledge-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiChoiceCardComponent,
    UiButtonDirective,
    LucidePlus,
    LucideTrash2,
  ],
  templateUrl: './religious-knowledge-form.component.html',
  styleUrls: ['./religious-knowledge-form.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ReligiousKnowledgeFormComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ReligiousKnowledgeFormComponent),
      multi: true,
    },
  ],
})
export class ReligiousKnowledgeFormComponent implements ControlValueAccessor, OnInit, OnDestroy, Validator {
  private readonly fb = inject(FormBuilder);
  private sub?: Subscription;
  private onTouched?: () => void;

  religiousKnowledgeForm!: FormGroup;
  readonly coranLevels = Object.values(CORAN_LEVEL);
  readonly arabicProficiencyLevels = Object.values(ArabicProficiency);
  readonly proficiencyLabels: Record<ArabicProficiency, string> = {
    [ArabicProficiency.CANNOT_READ]: 'Ne sait pas lire',
    [ArabicProficiency.READ_ONLY]: 'Sait lire sans comprendre',
    [ArabicProficiency.READ_AND_UNDERSTAND]: 'Sait lire et comprendre',
  };

  get aqida(): FormArray<FormGroup> {
    return this.religiousKnowledgeForm.get('aqida') as FormArray<FormGroup>;
  }

  get fiqh(): FormArray<FormGroup> {
    return this.religiousKnowledgeForm.get('fiqh') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    this.religiousKnowledgeForm = this.fb.group({
      arabicProficiency: [null, Validators.required],
      coranLevel: [''],
      aqida: this.fb.array([]),
      fiqh: this.fb.array([]),
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  selectArabicProficiency(level: ArabicProficiency): void {
    const ctrl = this.religiousKnowledgeForm.get('arabicProficiency');
    ctrl?.setValue(level);
    ctrl?.markAsDirty();
    ctrl?.markAsTouched();
    this.onTouched?.();
  }

  getError(ctrl: AbstractControl | null): string | null {
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) {
      return `Minimum ${ctrl.getError('minlength')?.requiredLength ?? 3} caractères requis.`;
    }
    return 'Valeur invalide.';
  }

  addAqida(): void {
    this.aqida.push(this.newKnowledgeGroup());
  }

  removeAqida(index: number): void {
    this.aqida.removeAt(index);
  }

  addFiqh(): void {
    this.fiqh.push(this.newKnowledgeGroup());
  }

  removeFiqh(index: number): void {
    this.fiqh.removeAt(index);
  }

  writeValue(val: Record<string, unknown> | null): void {
    if (val && this.religiousKnowledgeForm) {
      this.religiousKnowledgeForm.patchValue(val, { emitEvent: false });
    }
  }

  registerOnChange(fn: (val: Record<string, unknown>) => void): void {
    this.sub?.unsubscribe();
    this.sub = this.religiousKnowledgeForm.valueChanges.subscribe(fn);
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.religiousKnowledgeForm.disable();
    } else {
      this.religiousKnowledgeForm.enable();
    }
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.religiousKnowledgeForm?.valid ? null : { invalid: true };
  }

  private newKnowledgeGroup(): FormGroup {
    return this.fb.group({
      acquired: [true],
      bookName: ['', [Validators.required, Validators.minLength(3)]],
      teacherName: ['', Validators.minLength(3)],
      learningPlace: ['', Validators.minLength(3)],
    });
  }
}
