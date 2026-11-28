import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  LucideCalendarRange,
  LucideChevronDown,
  LucideChevronUp,
  LucideClock,
  LucideMegaphone,
  LucideScissors,
  LucideTag,
  LucideTrash,
} from '@lucide/angular';
import { startWith } from 'rxjs';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiControlDirective,
  UiFormFieldComponent,
} from '../../../../shared/ui';
import {
  addDaysIso,
  addMonthsEndIso,
  diffDaysInclusive,
  formatShortFr,
} from '../../utils/mandate-date.utils';

interface PhaseFormSnapshot {
  nom: string;
  dateDebut: string;
  dateFin: string;
  dateDebutInscription: string;
  dateFinInscription: string;
}

/**
 * Time-oriented phase editor card with duration shortcuts, registration window presets,
 * split action, and synchronization with the visual timeline.
 */
@Component({
  selector: 'app-phase-form-item',
  imports: [
    ReactiveFormsModule,
    UiBadgeComponent,
    UiButtonDirective,
    UiFormFieldComponent,
    UiControlDirective,
    LucideTag,
    LucideTrash,
    LucideClock,
    LucideScissors,
    LucideCalendarRange,
    LucideMegaphone,
    LucideChevronDown,
    LucideChevronUp,
  ],
  templateUrl: './phase-form-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-form-item.component.scss'],
})
export class PhaseFormItemComponent {
  readonly phaseForm = input.required<FormGroup>();
  readonly index = input.required<number>();
  readonly selected = input<boolean>(false);
  readonly mandateStartDate = input<string>('');
  readonly mandateEndDate = input<string>('');
  readonly maxSlotEndDate = input<string>('');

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
    };
  });

  constructor() {
    effect(onCleanup => {
      const group = this.phaseForm();
      const sub = group.valueChanges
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
      onCleanup(() => sub.unsubscribe());
    });

    effect(() => {
      if (this.selected()) {
        this.expanded.set(true);
      }
    });
  }

  protected toggleExpanded(): void {
    this.selectPhase.emit(this.index());
    this.expanded.update(v => !v);
  }

  protected onFocusCard(): void {
    this.selectPhase.emit(this.index());
  }

  protected applyDurationMonths(months: number): void {
    const group = this.phaseForm();
    const start = (group.get('dateDebut')?.value as string | null) || this.mandateStartDate();
    if (!start) return;

    const maxBound = this.maxSlotEndDate() || this.mandateEndDate() || undefined;
    const end = addMonthsEndIso(start, months, maxBound);
    group.patchValue({ dateDebut: start, dateFin: end });
    group.markAsDirty();
    this.selectPhase.emit(this.index());
  }

  protected applyUntilSlotEnd(): void {
    const group = this.phaseForm();
    const start = (group.get('dateDebut')?.value as string | null) || this.mandateStartDate();
    const end = this.maxSlotEndDate() || this.mandateEndDate();
    if (!start || !end || end < start) return;

    group.patchValue({ dateDebut: start, dateFin: end });
    group.markAsDirty();
    this.selectPhase.emit(this.index());
  }

  protected applyCampaignPreset(mode: 'full' | 'days15' | 'month1' | 'clear'): void {
    const group = this.phaseForm();
    if (mode === 'clear') {
      group.patchValue({ dateDebutInscription: null, dateFinInscription: null });
      group.markAsDirty();
      return;
    }

    const start = group.get('dateDebut')?.value as string | null;
    const phaseEnd = group.get('dateFin')?.value as string | null;
    if (!start || !phaseEnd) return;

    let regEnd = phaseEnd;
    if (mode === 'days15') {
      const candidate = addDaysIso(start, 14);
      regEnd = candidate < phaseEnd ? candidate : phaseEnd;
    } else if (mode === 'month1') {
      regEnd = addMonthsEndIso(start, 1, phaseEnd);
    }

    group.patchValue({
      dateDebutInscription: start,
      dateFinInscription: regEnd,
    });
    group.markAsDirty();
  }

  protected onSplit(): void {
    this.split.emit(this.index());
  }

  protected onDelete(): void {
    this.delete.emit(this.index());
  }
}
