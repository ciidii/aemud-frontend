import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BourseModel } from '../../../../../core/models/bourse.model';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent, UiModalComponent } from '../../../../../shared/ui';

@Component({
  selector: 'app-edit-bourse-info-modal',
  imports: [ReactiveFormsModule, UiModalComponent, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './edit-bourse-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-bourse-info-modal.component.scss'],
})
export class EditBourseInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() initialData!: BourseModel;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<BourseModel>();

  bourseForm!: FormGroup;

  ngOnInit(): void {
    this.bourseForm = this.fb.group({
      lebelle: [this.initialData?.libelle || '', Validators.required],
      montant: [this.initialData?.montant ?? null, [Validators.required, Validators.min(0)]],
    });
  }

  onSave(): void {
    if (this.bourseForm.valid) {
      const saveData = { ...this.initialData, ...this.bourseForm.value };
      this.save.emit(saveData);
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
