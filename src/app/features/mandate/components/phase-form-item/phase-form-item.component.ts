import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {FormGroup, ReactiveFormsModule} from '@angular/forms';
import {
  LucideChevronDown,
  LucideChevronUp,
  LucideClock,
  LucideMegaphone,
  LucideScissors,
  LucideTag,
  LucideTrash,
} from '@lucide/angular';
import {startWith} from 'rxjs';
import {getControlError, hasControlError} from '../../../../core/utils/form-error.utils';
import {UiBadgeComponent, UiButtonDirective, UiControlDirective, UiFormFieldComponent,} from '../../../../shared/ui';
import {addDaysIso, addMonthsEndIso, diffDaysInclusive, formatShortFr,} from '../../utils/mandate-date.utils';
import {
  TimelineOccupiedRange,
  TimelineRangePickerComponent,
  TimelineRangePreset,
} from '../timeline-range-picker/timeline-range-picker.component';

interface PhaseFormSnapshot {
  nom: string;
  dateDebut: string;
  dateFin: string;
  dateDebutInscription: string;
  dateFinInscription: string;
}

@Component({
  selector: 'app-phase-form-item',
  imports: [
    ReactiveFormsModule,
    UiBadgeComponent,
    UiButtonDirective,
    UiFormFieldComponent,
    UiControlDirective,
    TimelineRangePickerComponent,
    LucideTag,
    LucideTrash,
    LucideClock,
    LucideMegaphone,
    LucideScissors,
    LucideChevronDown,
    LucideChevronUp,
  ],
  templateUrl: './phase-form-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-form-item.component.scss'],
})
export class PhaseFormItemComponent {
  private readonly cdr = inject(ChangeDetectorRef);

  readonly phaseForm = input.required<FormGroup>();
  readonly index = input.required<number>();
  readonly selected = input<boolean>(false);
  readonly mandateStartDate = input<string>('');
  readonly mandateEndDate = input<string>('');
  readonly maxSlotEndDate = input<string>('');
  readonly siblingOccupiedRanges = input<readonly TimelineOccupiedRange[]>([]);

  readonly delete = output<number>();
  readonly selectPhase = output<number>();
  readonly split = output<number>();

  readonly expanded = signal<boolean>(true);
  private readonly snapshot = signal<PhaseFormSnapshot>({
    nom: '',
    dateDebut: '',
    dateFin: '',
    dateDebutInscription: '',
    dateFinInscription: '',
  });

  protected readonly summary = computed(() => {
    const s = this.snapshot();
    const durationDays = s.dateDebut && s.dateFin && s.dateDebut <= s.dateFin
      ? diffDaysInclusive(s.dateDebut, s.dateFin)
      : 0;
    const approxMonths = durationDays > 0 ? Math.max(1, Math.round(durationDays / 30.4)) : 0;

    const regDays = s.dateDebutInscription && s.dateFinInscription && s.dateDebutInscription <= s.dateFinInscription
      ? diffDaysInclusive(s.dateDebutInscription, s.dateFinInscription)
      : 0;

    return {
      title: s.nom || `Phase ${this.index() + 1}`,
      dateRange:
        s.dateDebut && s.dateFin
          ? `${formatShortFr(s.dateDebut, false)} → ${formatShortFr(s.dateFin, false)}`
          : 'Dates à définir',
      durationDays,
      durationLabel:
        durationDays > 0
          ? `${durationDays} j${durationDays >= 28 ? ` (~${approxMonths} mois)` : ''}`
          : null,
      regDays,
      canSplit: durationDays >= 2,
      hasStart: Boolean(s.dateDebut),
      dateDebut: s.dateDebut,
      dateFin: s.dateFin,
      dateDebutInscription: s.dateDebutInscription,
      dateFinInscription: s.dateFinInscription,
    };
  });

  protected readonly phasePickerMinDate = computed(() => {
    const mStart = this.mandateStartDate();
    const pStart = this.snapshot().dateDebut;
    if (mStart && pStart) return pStart < mStart ? pStart : mStart;
    return mStart || pStart;
  });

  protected readonly phasePickerMaxDate = computed(() => {
    const mEnd = this.mandateEndDate();
    const pEnd = this.snapshot().dateFin;
    if (mEnd && pEnd) return pEnd > mEnd ? pEnd : mEnd;
    return mEnd || pEnd;
  });

  protected readonly phasePresets = computed<readonly TimelineRangePreset[]>(() => {
    const s = this.snapshot();
    const anchorStart = s.dateDebut || this.mandateStartDate();
    if (!anchorStart) return [];

    const slotLimit = this.maxSlotEndDate() || this.mandateEndDate() || undefined;
    const presets: TimelineRangePreset[] = [
      { id: '1m', label: '1 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 1, slotLimit) },
      { id: '3m', label: '3 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 3, slotLimit) },
      { id: '6m', label: '6 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 6, slotLimit) },
    ];

    if (slotLimit && slotLimit >= anchorStart) {
      presets.push({ id: 'slot-end', label: 'Jusqu’au terme', startDate: anchorStart, endDate: slotLimit });
    }

    return presets.filter(p => p.endDate >= p.startDate);
  });

  protected readonly campaignPresets = computed<readonly TimelineRangePreset[]>(() => {
    const s = this.snapshot();
    const phaseStart = s.dateDebut;
    const phaseEnd = s.dateFin;
    if (!phaseStart || !phaseEnd || phaseStart > phaseEnd) return [];

    const d15Candidate = addDaysIso(phaseStart, 14);
    const d15End = d15Candidate < phaseEnd ? d15Candidate : phaseEnd;

    return [
      { id: '15d', label: '15 premiers j', startDate: phaseStart, endDate: d15End },
      { id: '1m', label: '1er mois', startDate: phaseStart, endDate: addMonthsEndIso(phaseStart, 1, phaseEnd) },
      { id: 'full', label: 'Toute la phase', startDate: phaseStart, endDate: phaseEnd },
    ];
  });

  constructor() {
    effect(onCleanup => {
      const group = this.phaseForm();
      const valSub = group.valueChanges
        .pipe(startWith(group.getRawValue()))
        .subscribe((val: Record<string, string | null | undefined>) => {
          this.snapshot.set({
            nom: val['nom'] ?? '',
            dateDebut: val['dateDebut'] ?? '',
            dateFin: val['dateFin'] ?? '',
            dateDebutInscription: val['dateDebutInscription'] ?? '',
            dateFinInscription: val['dateFinInscription'] ?? '',
          });
        });

      const evtSub = group.events.subscribe(() => {
        if (group.invalid && group.touched) {
          this.expanded.set(true);
        }
        this.cdr.markForCheck();
      });

      onCleanup(() => {
        valSub.unsubscribe();
        evtSub.unsubscribe();
      });
    });

    effect(() => {
      if (this.selected()) {
        this.expanded.set(true);
      }
    });
  }

  protected getControlErrorMsg(fieldName: string, label: string): string | null {
    const ctrl = this.phaseForm().get(fieldName);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  protected getPhaseDatesError(): string | null {
    return (
      this.getControlErrorMsg('dateDebut', 'Date de début') ||
      this.getControlErrorMsg('dateFin', 'Date de fin')
    );
  }

  protected getCampaignDatesError(): string | null {
    return (
      this.getControlErrorMsg('dateDebutInscription', 'Début des inscriptions') ||
      this.getControlErrorMsg('dateFinInscription', 'Fin des inscriptions')
    );
  }

  protected toggleExpanded(): void {
    this.selectPhase.emit(this.index());
    this.expanded.update(v => !v);
  }

  protected onFocusCard(): void {
    this.selectPhase.emit(this.index());
  }

  protected onPhaseRangeChange(range: { startDate: string; endDate: string }): void {
    const group = this.phaseForm();
    let regStart = (group.get('dateDebutInscription')?.value as string | null) || null;
    let regEnd = (group.get('dateFinInscription')?.value as string | null) || null;

    if (regStart) {
      if (regStart < range.startDate) regStart = range.startDate;
      if (regStart > range.endDate) regStart = null;
    }
    if (regEnd) {
      if (regEnd > range.endDate) regEnd = range.endDate;
      if (regEnd < range.startDate) regEnd = null;
    }
    if (regStart && regEnd && regStart > regEnd) {
      regStart = null;
      regEnd = null;
    }

    group.patchValue({
      dateDebut: range.startDate,
      dateFin: range.endDate,
      dateDebutInscription: regStart,
      dateFinInscription: regEnd,
    });
    group.get('dateDebut')?.markAsDirty();
    group.get('dateDebut')?.markAsTouched();
    group.get('dateFin')?.markAsDirty();
    group.get('dateFin')?.markAsTouched();
    this.selectPhase.emit(this.index());
  }

  protected onCampaignRangeChange(range: { startDate: string; endDate: string }): void {
    const group = this.phaseForm();
    group.patchValue({
      dateDebutInscription: range.startDate,
      dateFinInscription: range.endDate,
    });
    group.get('dateDebutInscription')?.markAsDirty();
    group.get('dateDebutInscription')?.markAsTouched();
    group.get('dateFinInscription')?.markAsDirty();
    group.get('dateFinInscription')?.markAsTouched();
    this.selectPhase.emit(this.index());
  }

  protected onCampaignClear(): void {
    const group = this.phaseForm();
    group.patchValue({ dateDebutInscription: null, dateFinInscription: null });
    group.markAsDirty();
    this.selectPhase.emit(this.index());
  }

  protected onSplit(): void {
    this.split.emit(this.index());
  }

  protected onDelete(): void {
    this.delete.emit(this.index());
  }
}
