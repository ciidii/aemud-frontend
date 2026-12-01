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
import {ContactInfoRequest} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {UiButtonDirective, UiModalComponent} from '../../../../../shared/ui';
import {ContactInfoFormComponent} from '../../../components/member-add/contact-info-form/contact-info-form.component';

export interface ContactEditData extends ContactInfoRequest {
  addressInDakar?: string;
  addressOnCampus?: string;
}

@Component({
  selector: 'app-edit-contact-info-modal',
  imports: [ReactiveFormsModule, ContactInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-contact-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditContactInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly toastService = inject(ToastService);

  @ViewChild(ContactInfoFormComponent) childForm?: ContactInfoFormComponent;

  @Input() initialData!: ContactEditData;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<ContactEditData>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      contactInfo: [this.initialData],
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
    this.save.emit(this.editForm.value.contactInfo as ContactEditData);
  }

  onClose(): void {
    this.closed.emit();
  }
}
