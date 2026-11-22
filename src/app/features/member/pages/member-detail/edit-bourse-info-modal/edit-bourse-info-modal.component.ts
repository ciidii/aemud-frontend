import {ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';

import {BourseModel} from '../../../../../core/models/bourse.model';

@Component({
    selector: 'app-edit-bourse-info-modal',
    imports: [ReactiveFormsModule],
    templateUrl: './edit-bourse-info-modal.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./edit-bourse-info-modal.component.scss']
})
export class EditBourseInfoModalComponent implements OnInit {
  @Input() initialData!: BourseModel;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<BourseModel>();
  bourseForm!: FormGroup;
  private fb = inject(FormBuilder);

  ngOnInit(): void {
    this.bourseForm = this.fb.group({
      lebelle: [this.initialData?.libelle || '', Validators.required],
      montant: [this.initialData?.montant || null, [Validators.required, Validators.min(0)]]
    });
  }

  onSave(): void {
    if (this.bourseForm.valid) {
      // Merge the form value with the initial data to keep the bourseId
      const saveData = {...this.initialData, ...this.bourseForm.value};
      this.save.emit(saveData);
      this.onClose();
    }
  }

  onClose(): void {
    this.close.emit();
  }
}
