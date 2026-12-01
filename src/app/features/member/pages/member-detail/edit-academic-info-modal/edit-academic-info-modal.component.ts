import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {AcademicInfoRequest, MembershipInfo} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {UiButtonDirective, UiModalComponent} from '../../../../../shared/ui';
import {
  AcademicInfoFormComponent
} from '../../../components/member-add/academic-info-form/academic-info-form.component';

export type AcademicAndMembershipData = AcademicInfoRequest & MembershipInfo;

@Component({
  selector: 'app-edit-academic-info-modal',
  imports: [ReactiveFormsModule, AcademicInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-academic-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditAcademicInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly toastService = inject(ToastService);

  @ViewChild(AcademicInfoFormComponent) childForm?: AcademicInfoFormComponent;

  @Input() initialData!: AcademicAndMembershipData;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<AcademicAndMembershipData>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      academicInfo: [this.initialData],
    });
  }

  onSave(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      this.childForm?.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    this.save.emit(this.editForm.value.academicInfo);
  }

  onClose(): void {
    this.closed.emit();
  }
}
