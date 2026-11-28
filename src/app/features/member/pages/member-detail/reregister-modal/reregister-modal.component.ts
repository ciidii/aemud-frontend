import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TypeInscription } from '../../../../../core/models/member-data.model';
import {
  UiButtonDirective,
  UiControlDirective,
  UiFormFieldComponent,
  UiModalComponent,
  UiSwitchComponent,
} from '../../../../../shared/ui';
import { PeriodeMandatDto } from '../../../../configuration/periode-mandat/models/periode-mandat.model';

@Component({
  selector: 'app-reregister-modal',
  imports: [
    ReactiveFormsModule,
    UiModalComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiButtonDirective,
  ],
  templateUrl: './reregister-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './reregister-modal.component.scss',
})
export class ReregisterModalComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);

  @Input() availableMandats: PeriodeMandatDto[] = [];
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
  }

  onSave(): void {
    if (this.reregisterForm.valid) {
      this.save.emit(this.reregisterForm.value);
      this.closed.emit();
    }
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
