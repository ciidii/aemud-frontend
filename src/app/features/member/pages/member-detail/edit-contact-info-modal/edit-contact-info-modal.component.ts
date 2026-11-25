import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ContactInfoRequest } from '../../../../../core/models/member-data.model';
import { UiButtonDirective, UiModalComponent } from '../../../../../shared/ui';
import { ContactInfoFormComponent } from '../../../components/member-add/contact-info-form/contact-info-form.component';

@Component({
  selector: 'app-edit-contact-info-modal',
  imports: [ReactiveFormsModule, ContactInfoFormComponent, UiModalComponent, UiButtonDirective],
  templateUrl: './edit-contact-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-contact-info-modal.component.scss'],
})
export class EditContactInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() initialData!: ContactInfoRequest;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<ContactInfoRequest>();

  editForm!: FormGroup;

  ngOnInit(): void {
    this.editForm = this.fb.group({
      contactInfo: [this.initialData],
    });
  }

  onSave(): void {
    if (this.editForm.valid) {
      this.save.emit(this.editForm.value.contactInfo);
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
