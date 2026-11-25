import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Commission } from '../../../../core/models/member-data.model';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-commission-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './commission-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./commission-form.component.scss'],
})
export class CommissionFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() commission: Commission | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<Commission>();
  @Output() closeModal = new EventEmitter<void>();

  commissionForm!: FormGroup;

  ngOnInit(): void {
    this.commissionForm = this.fb.group({
      id: [this.commission?.id],
      name: [this.commission?.name || '', [Validators.required, Validators.minLength(3)]],
    });
  }

  get nameError(): string | null {
    const ctrl = this.commissionForm?.get('name');
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) return 'Minimum 3 caractères requis.';
    return 'Valeur invalide.';
  }

  onSubmit(): void {
    if (this.commissionForm.invalid) {
      this.commissionForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.commissionForm.value);
  }
}
