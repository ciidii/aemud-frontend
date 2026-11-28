import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Club} from '../../../../core/models/member-data.model';
import {ToastService} from '../../../../core/services/toast.service';
import {duplicateValueValidator, getControlError, hasControlError,} from '../../../../core/utils/form-error.utils';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiControlDirective} from '../../../../shared/ui/form-field/ui-control.directive';
import {UiFormFieldComponent} from '../../../../shared/ui/form-field/ui-form-field.component';

@Component({
  selector: 'app-club-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './club-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./club-form.component.scss'],
})
export class ClubFormComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly toastService = inject(ToastService);

  @Input() club: Club | null = null;
  @Input() existingClubs: Club[] = [];
  @Input() serverError: { field?: string; message: string } | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<Club>();
  @Output() closeModal = new EventEmitter<void>();

  clubForm!: FormGroup;

  ngOnInit(): void {
    this.clubForm = this.fb.group({
      id: [this.club?.id],
      name: [
        this.club?.name || '',
        [
          Validators.required,
          Validators.minLength(3),
          duplicateValueValidator(
            () => this.existingClubs.filter(c => c.id !== this.club?.id).map(c => c.name),
            'Un club avec ce nom existe déjà.'
          ),
        ],
      ],
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.clubForm) return;

    if (changes['club']) {
      this.clubForm.reset({
        id: this.club?.id,
        name: this.club?.name || '',
      });
    }

    if (changes['existingClubs'] || changes['club']) {
      this.clubForm.get('name')?.updateValueAndValidity({ emitEvent: false });
    }

    if (changes['serverError'] && this.serverError) {
      const ctrl = this.clubForm.get(this.serverError.field || 'name') || this.clubForm.get('name');
      if (ctrl) {
        ctrl.setErrors({ ...(ctrl.errors ?? {}), serverError: this.serverError.message });
        ctrl.markAsTouched();
        ctrl.markAsDirty();
        this.cdr.markForCheck();
      }
    }
  }

  get nameError(): string | null {
    const ctrl = this.clubForm?.get('name');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Nom du club' });
  }

  onSubmit(): void {
    if (this.clubForm.invalid) {
      this.clubForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    const raw = this.clubForm.getRawValue() as Club;
    this.save.emit({
      ...raw,
      name: (raw.name || '').trim(),
    });
  }
}
