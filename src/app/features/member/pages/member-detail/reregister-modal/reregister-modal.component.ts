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
import {TypeInscription} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiModalComponent,
  UiSwitchComponent,
} from '../../../../../shared/ui';
import {PeriodeMandatDto} from '../../../../configuration/periode-mandat/models/periode-mandat.model';

@Component({
  selector: 'app-reregister-modal',
  imports: [
    ReactiveFormsModule,
    UiModalComponent,
    UiFormFieldComponent,
    UiCalloutComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiButtonDirective,
  ],
  templateUrl: './reregister-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReregisterModalComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);

  @Input() availableMandats: PeriodeMandatDto[] = [];
  @Input() isSubmitting = false;
  @Input() serverError: string | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<Record<string, unknown>>();

  reregisterForm!: FormGroup;
  readonly registrationTypes = Object.values(TypeInscription);

  ngOnInit(): void {
    this.reregisterForm = this.formBuilder.group({
      phaseId: [null, Validators.required],
      statusPayment: [false, Validators.required],
      registrationType: [TypeInscription.INITIAL, Validators.required],
    });

    this.reregisterForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  getError(field: 'phaseId' | 'registrationType', label: string): string | null {
    const ctrl = this.reregisterForm?.get(field);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  onSave(): void {
    if (this.reregisterForm.invalid) {
      this.reregisterForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning('Veuillez sélectionner la phase et le type d\'inscription.');
      return;
    }
    this.save.emit(this.reregisterForm.value as Record<string, unknown>);
  }

  onClose(): void {
    this.closed.emit();
  }

  private toDate(dateArray: [number, number, number]): Date {
    if (!dateArray) return new Date(NaN);
    const [year, month, day] = dateArray;
    return new Date(year, month - 1, day);
  }

  getPeriodeStatus(mandat: PeriodeMandatDto): 'PASSED' | 'CURRENT' | 'FUTURE' {
    if (mandat.estActif) return 'CURRENT';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = this.toDate(mandat.dateFin);
    return endDate < today ? 'PASSED' : 'FUTURE';
  }
}
