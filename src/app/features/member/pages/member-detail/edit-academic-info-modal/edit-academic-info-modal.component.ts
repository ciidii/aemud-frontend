import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AcademicInfoRequest, MembershipInfo } from '../../../../../core/models/member-data.model';
import { UiButtonDirective, UiModalComponent } from '../../../../../shared/ui';
import { AcademicInfoFormComponent } from '../../../components/member-add/academic-info-form/academic-info-form.component';

export type AcademicAndMembershipData = AcademicInfoRequest & MembershipInfo;

@Component({
  selector: 'app-edit-academic-info-modal',
  imports: [ReactiveFormsModule, AcademicInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-academic-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-academic-info-modal.component.scss'],
})
export class EditAcademicInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() initialData!: AcademicAndMembershipData;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<AcademicAndMembershipData>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      academicInfo: [this.initialData],
    });
  }

  onSave(): void {
    if (this.editForm.valid) {
      this.save.emit(this.editForm.value.academicInfo);
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
