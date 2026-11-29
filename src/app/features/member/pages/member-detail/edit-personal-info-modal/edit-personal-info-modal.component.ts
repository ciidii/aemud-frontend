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
import {PersonalInfo} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {UiButtonDirective, UiModalComponent} from '../../../../../shared/ui';
import {
  PersonalInfoFormComponent
} from '../../../components/member-add/personal-info-form/personal-info-form.component';

@Component({
  selector: 'app-edit-personal-info-modal',
  imports: [ReactiveFormsModule, PersonalInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-personal-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditPersonalInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly toastService = inject(ToastService);

  @ViewChild(PersonalInfoFormComponent) childForm?: PersonalInfoFormComponent;

  @Input() initialData!: PersonalInfo;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<PersonalInfo>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      personalInfo: [this.initialData],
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
    this.save.emit(this.editForm.value.personalInfo);
  }

  onClose(): void {
    this.closed.emit();
  }
}
