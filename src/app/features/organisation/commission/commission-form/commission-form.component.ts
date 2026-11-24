import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Commission } from '../../../../core/models/member-data.model';
import { ValidationMessageComponent } from '../../../../shared/components/validation-message/validation-message.component';
import { UiButtonDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-commission-form',
  imports: [ReactiveFormsModule, ValidationMessageComponent, UiFormFieldComponent, UiButtonDirective],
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

  onSubmit(): void {
    if (this.commissionForm.invalid) {
      this.commissionForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.commissionForm.value);
  }
}
