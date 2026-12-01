import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {BourseModel} from '../../../../core/models/bourse.model';
import {ToastService} from '../../../../core/services/toast.service';
import {duplicateValueValidator, getControlError, hasControlError,} from '../../../../core/utils/form-error.utils';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiControlDirective} from '../../../../shared/ui/form-field/ui-control.directive';
import {UiFormFieldComponent} from '../../../../shared/ui/form-field/ui-form-field.component';

export interface ModalServerFieldError {
  field?: string;
  message: string;
}

@Component({
  selector: 'app-bourse-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './bourse-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./bourse-form.component.scss'],
})
export class BourseFormComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly toastService = inject(ToastService);

  @Input() bourse: BourseModel | null = null;
  @Input() existingBourses: BourseModel[] = [];
  @Input() serverError: ModalServerFieldError | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<BourseModel>();
  @Output() closeModal = new EventEmitter<void>();

  bourseForm!: FormGroup;

  ngOnInit(): void {
    this.bourseForm = this.fb.group({
      id: [this.bourse?.id],
      libelle: [
        this.bourse?.libelle || '',
        [
          Validators.required,
          Validators.minLength(3),
          duplicateValueValidator(
            () => this.existingBourses.filter(b => b.id !== this.bourse?.id).map(b => b.libelle),
            'Une bourse avec ce libellé existe déjà.'
          ),
        ],
      ],
      montant: [this.bourse?.montant ?? null, [Validators.required, Validators.min(1)]],
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.bourseForm) return;

    if (changes['bourse']) {
      this.bourseForm.reset({
        id: this.bourse?.id,
        libelle: this.bourse?.libelle || '',
        montant: this.bourse?.montant ?? null,
      });
    }

    if (changes['existingBourses'] || changes['bourse']) {
      this.bourseForm.get('libelle')?.updateValueAndValidity({ emitEvent: false });
    }

    if (changes['serverError'] && this.serverError) {
      const targetField =
        this.serverError.field && this.bourseForm.get(this.serverError.field)
          ? this.serverError.field
          : 'libelle';
      const ctrl = this.bourseForm.get(targetField);
      if (ctrl) {
        ctrl.setErrors({ ...(ctrl.errors ?? {}), serverError: this.serverError.message });
        ctrl.markAsTouched();
        ctrl.markAsDirty();
        this.cdr.markForCheck();
      }
    }
  }

  getError(ctrlName: 'libelle' | 'montant'): string | null {
    const ctrl = this.bourseForm?.get(ctrlName);
    if (!hasControlError(ctrl)) return null;
    if (ctrlName === 'montant' && ctrl?.hasError('min')) {
      return 'Le montant doit être supérieur à 0.';
    }
    return getControlError(ctrl, {
      label: ctrlName === 'libelle' ? 'Type de bourse' : 'Montant (XAF)',
    });
  }

  onSubmit(): void {
    if (this.bourseForm.invalid) {
      this.bourseForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    const raw = this.bourseForm.getRawValue() as BourseModel;
    this.save.emit({
      ...raw,
      libelle: (raw.libelle || '').trim(),
    });
  }
}
