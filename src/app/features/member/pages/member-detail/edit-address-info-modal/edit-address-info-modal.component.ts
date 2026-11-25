import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent, UiModalComponent } from '../../../../../shared/ui';

export interface AddressInfo {
  addressInDakar: string;
  addressToCampus: string;
}

@Component({
  selector: 'app-edit-address-info-modal',
  imports: [ReactiveFormsModule, UiModalComponent, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './edit-address-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./edit-address-info-modal.component.scss'],
})
export class EditAddressInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() initialData!: AddressInfo;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<AddressInfo>();

  addressForm!: FormGroup;

  ngOnInit(): void {
    this.addressForm = this.fb.group({
      addressInDakar: [this.initialData?.addressInDakar || '', Validators.required],
      addressToCampus: [this.initialData?.addressToCampus || '', Validators.required],
    });
  }

  onSave(): void {
    if (this.addressForm.valid) {
      this.save.emit(this.addressForm.value);
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
