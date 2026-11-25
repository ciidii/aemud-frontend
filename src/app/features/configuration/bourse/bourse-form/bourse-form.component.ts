import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BourseModel } from '../../../../core/models/bourse.model';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-bourse-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './bourse-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./bourse-form.component.scss'],
})
export class BourseFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() bourse: BourseModel | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<BourseModel>();
  @Output() closeModal = new EventEmitter<void>();

  bourseForm!: FormGroup;

  ngOnInit(): void {
    this.bourseForm = this.fb.group({
      id: [this.bourse?.id],
      libelle: [this.bourse?.libelle || '', [Validators.required, Validators.minLength(3)]],
      montant: [this.bourse?.montant ?? null, [Validators.required, Validators.min(1)]],
    });
  }

  getError(ctrlName: 'libelle' | 'montant'): string | null {
    const ctrl = this.bourseForm?.get(ctrlName);
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) return 'Minimum 3 caractères requis.';
    if (ctrl.hasError('min')) return 'Le montant doit être supérieur à 0.';
    return 'Valeur invalide.';
  }

  onSubmit(): void {
    if (this.bourseForm.invalid) {
      this.bourseForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.bourseForm.value);
  }
}
