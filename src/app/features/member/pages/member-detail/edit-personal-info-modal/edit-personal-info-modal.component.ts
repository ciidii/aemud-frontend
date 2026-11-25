import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PersonalInfo } from '../../../../../core/models/member-data.model';
import { UiButtonDirective, UiModalComponent } from '../../../../../shared/ui';
import { PersonalInfoFormComponent } from '../../../components/member-add/personal-info-form/personal-info-form.component';

@Component({
  selector: 'app-edit-personal-info-modal',
  imports: [ReactiveFormsModule, PersonalInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-personal-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-personal-info-modal.component.scss'],
})
export class EditPersonalInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() initialData!: PersonalInfo;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<PersonalInfo>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      personalInfo: [this.initialData],
    });
  }

  onSave(): void {
    if (this.editForm.valid) {
      this.save.emit(this.editForm.value.personalInfo);
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
