import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Commission, CommissionAccessMode } from '../../../../core/models/member-data.model';
import { AemudSection } from '../../../../core/models/user.model';
import { SessionService } from '../../../../core/services/session.service';
import { UiBadgeComponent, UiButtonDirective, UiControlDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-commission-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective, UiBadgeComponent],
  templateUrl: './commission-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./commission-form.component.scss'],
})
export class CommissionFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly sessionService = inject(SessionService);

  @Input() commission: Commission | null = null;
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
      name: [this.commission?.name || '', [Validators.required, Validators.minLength(3)]],
      section: [{ value: initialSection, disabled: !this.isGlobalScope }, Validators.required],
      accessMode: [initialAccessMode, Validators.required],
    });
  }

  get nameError(): string | null {
    const ctrl = this.commissionForm?.get('name');
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) return 'Minimum 3 caractères requis.';
    return 'Valeur invalide.';
  }

  onSubmit(): void {
    if (this.commissionForm.invalid) {
      this.commissionForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.commissionForm.getRawValue());
  }
}
