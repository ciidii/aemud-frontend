import {ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from "@angular/forms";

import {TypeInscription} from "../../../../../core/models/member-data.model";
import {PeriodeMandatDto} from "../../../../configuration/periode-mandat/models/periode-mandat.model";

@Component({
    selector: 'app-reregister-modal',
    imports: [
    ReactiveFormsModule
],
    templateUrl: './reregister-modal.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './reregister-modal.component.scss'
})
export class ReregisterModalComponent implements OnInit {
  @Input() availableMandats: PeriodeMandatDto[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  reregisterForm!: FormGroup;
  registrationTypes = Object.values(TypeInscription);

  private formBuilder = inject(FormBuilder);

  ngOnInit(): void {
    this.reregisterForm = this.formBuilder.group({
      phaseId: [null, Validators.required],
      statusPayment: [false, Validators.required],
      registrationType: [TypeInscription.INITIAL, Validators.required]
    });
  }

  onSave(): void {
    if (this.reregisterForm.valid) {
      this.save.emit(this.reregisterForm.value);
      this.close.emit();
    }
  }

  onClose(): void {
    this.close.emit();
  }

  private toDate(dateArray: [number, number, number]): Date {
    if (!dateArray) return new Date(NaN);
    const [year, month, day] = dateArray;
    return new Date(year, month - 1, day);
  }

  getPeriodeStatus(mandat: PeriodeMandatDto): 'PASSED' | 'CURRENT' | 'FUTURE' {
    if (mandat.estActif) {
      return 'CURRENT';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = this.toDate(mandat.dateFin);

    if (endDate < today) {
      return 'PASSED';
    }
    return 'FUTURE';
  }
}
