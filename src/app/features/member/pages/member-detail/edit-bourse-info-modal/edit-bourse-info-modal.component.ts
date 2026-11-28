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
import {BourseModel} from '../../../../../core/models/bourse.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {UiButtonDirective, UiControlDirective, UiFormFieldComponent, UiModalComponent} from '../../../../../shared/ui';

@Component({
  selector: 'app-edit-bourse-info-modal',
  imports: [ReactiveFormsModule, UiModalComponent, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './edit-bourse-info-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditBourseInfoModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);

  @Input() initialData!: BourseModel;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<BourseModel>();

  bourseForm!: FormGroup;

  ngOnInit(): void {
    this.bourseForm = this.fb.group({
      libelle: [this.initialData?.libelle || '', [Validators.required, Validators.minLength(2)]],
      montant: [this.initialData?.montant ?? null, [Validators.required, Validators.min(0)]],
    });

    this.bourseForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  getError(field: 'libelle' | 'montant', label: string): string | null {
    const ctrl = this.bourseForm?.get(field);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  onSave(): void {
    if (this.bourseForm.invalid) {
      this.bourseForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    const saveData: BourseModel = { ...this.initialData, ...this.bourseForm.value };
    this.save.emit(saveData);
    this.onClose();
  }

  onClose(): void {
    this.closed.emit();
  }
}
