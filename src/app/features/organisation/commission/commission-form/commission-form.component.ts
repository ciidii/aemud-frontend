import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Commission, CommissionAccessMode} from '../../../../core/models/member-data.model';
import {AemudSection} from '../../../../core/models/user.model';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {duplicateValueValidator, getControlError, hasControlError,} from '../../../../core/utils/form-error.utils';
import {UiBadgeComponent} from '../../../../shared/ui/badge/ui-badge.component';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiControlDirective} from '../../../../shared/ui/form-field/ui-control.directive';
import {UiFormFieldComponent} from '../../../../shared/ui/form-field/ui-form-field.component';

@Component({
  selector: 'app-commission-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective, UiBadgeComponent],
  templateUrl: './commission-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./commission-form.component.scss'],
})
export class CommissionFormComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);

  @Input() commission: Commission | null = null;
  @Input() existingCommissions: Commission[] = [];
  @Input() serverError: { field?: string; message: string } | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<Commission>();
  @Output() closeModal = new EventEmitter<void>();

  commissionForm!: FormGroup;
  isGlobalScope = true;
  restrictedSection: AemudSection | null = null;

  ngOnInit(): void {
    this.isGlobalScope = this.sessionService.isGlobalScope();
    this.restrictedSection = this.sessionService.getRestrictedSection();
    const initialSection: AemudSection =
      this.commission?.section || this.restrictedSection || 'MASCULINE';
    const initialAccessMode: CommissionAccessMode =
      this.commission?.accessMode || 'OPEN';

    this.commissionForm = this.fb.group({
      id: [this.commission?.id],
      name: [
        this.commission?.name || '',
        [
          Validators.required,
          Validators.minLength(3),
          duplicateValueValidator(
            () => {
              const selectedSection: AemudSection =
                this.commissionForm?.get('section')?.value || initialSection;
              return this.existingCommissions
                .filter(
                  c =>
                    c.id !== this.commission?.id &&
                    (c.section ?? 'MASCULINE') === selectedSection
                )
                .map(c => c.name);
            },
            'Une commission avec ce nom existe déjà dans cette section.'
          ),
        ],
      ],
      section: [{ value: initialSection, disabled: !this.isGlobalScope }, Validators.required],
      accessMode: [initialAccessMode, Validators.required],
    });

    this.commissionForm
      .get('section')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.commissionForm.get('name')?.updateValueAndValidity();
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.commissionForm) return;

    if (changes['commission']) {
      const nextSection: AemudSection =
        this.commission?.section || this.restrictedSection || 'MASCULINE';
      this.commissionForm.reset({
        id: this.commission?.id,
        name: this.commission?.name || '',
        section: nextSection,
        accessMode: this.commission?.accessMode || 'OPEN',
      });
      if (!this.isGlobalScope) {
        this.commissionForm.get('section')?.disable({ emitEvent: false });
      }
    }

    if (changes['existingCommissions'] || changes['commission']) {
      this.commissionForm.get('name')?.updateValueAndValidity({ emitEvent: false });
    }

    if (changes['serverError'] && this.serverError) {
      const ctrl =
        this.commissionForm.get(this.serverError.field || 'name') ||
        this.commissionForm.get('name');
      if (ctrl) {
        ctrl.setErrors({ ...(ctrl.errors ?? {}), serverError: this.serverError.message });
        ctrl.markAsTouched();
        ctrl.markAsDirty();
        this.cdr.markForCheck();
      }
    }
  }

  get nameError(): string | null {
    const ctrl = this.commissionForm?.get('name');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Nom de la commission' });
  }

  onSubmit(): void {
    if (this.commissionForm.invalid) {
      this.commissionForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      return;
    }
    const raw = this.commissionForm.getRawValue() as Commission;
    this.save.emit({
      ...raw,
      name: (raw.name || '').trim(),
    });
  }
}
