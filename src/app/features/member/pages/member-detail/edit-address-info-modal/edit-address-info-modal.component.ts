import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ToastService} from '../../../../../core/services/toast.service';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {UiButtonDirective, UiControlDirective, UiFormFieldComponent, UiModalComponent} from '../../../../../shared/ui';

export interface AddressInfo {
  addressInDakar: string;
  addressToCampus: string;
  holidayAddress?: string;
}

@Component({
  selector: 'app-edit-address-info-modal',
  imports: [ReactiveFormsModule, UiModalComponent, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './edit-address-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditAddressInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);

  @Input() initialData?: AddressInfo | null;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<AddressInfo>();

  addressForm!: FormGroup;

  ngOnInit(): void {
    this.addressForm = this.fb.group({
      addressInDakar: [this.initialData?.addressInDakar || '', Validators.required],
      addressToCampus: [this.initialData?.addressToCampus || '', Validators.required],
      holidayAddress: [this.initialData?.holidayAddress || ''],
    });

    this.addressForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  getError(field: 'addressInDakar' | 'addressToCampus', label: string): string | null {
    const ctrl = this.addressForm?.get(field);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  onSave(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    this.save.emit(this.addressForm.value as AddressInfo);
  }

  onClose(): void {
    this.closed.emit();
  }
}
