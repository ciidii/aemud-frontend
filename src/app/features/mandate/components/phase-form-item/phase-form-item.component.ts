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
import {LucideTag, LucideTrash, LucideX} from '@lucide/angular';
import {startWith} from 'rxjs';
import {getControlError, hasControlError} from '../../../../core/utils/form-error.utils';
import {UiBadgeComponent, UiButtonDirective, UiControlDirective, UiFormFieldComponent} from '../../../../shared/ui';
import {addDaysIso, addMonthsEndIso, diffDaysInclusive} from '../../utils/mandate-date.utils';

export interface CampaignSuggestionPreset {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
}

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
    LucideTag,
    LucideTrash,
    LucideX,
  ],
  templateUrl: './phase-form-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-form-item.component.scss'],
})
export class PhaseFormItemComponent {
  private readonly cdr = inject(ChangeDetectorRef);

  readonly phaseForm = input.required<FormGroup>();
  readonly index = input.required<number>();
  readonly mandateStartDate = input<string>('');
  readonly mandateEndDate = input<string>('');

  readonly delete = output<number>();

  private readonly snapshot = signal<PhaseFormSnapshot>({
    nom: '',
    dateDebut: '',
    dateFin: '',
    dateDebutInscription: '',
    dateFinInscription: '',
  });

  protected readonly summary = computed(() => {
    const s = this.snapshot();
    const durationDays =
      s.dateDebut && s.dateFin && s.dateDebut <= s.dateFin
        ? diffDaysInclusive(s.dateDebut, s.dateFin)
        : 0;

    return {
      title: s.nom || `Phase ${this.index() + 1}`,
      durationDays,
      dateDebut: s.dateDebut,
      dateFin: s.dateFin,
      dateDebutInscription: s.dateDebutInscription,
      hasInscriptionDates: Boolean(s.dateDebutInscription || s.dateFinInscription),
    };
  });

  protected readonly campaignSuggestions = computed<CampaignSuggestionPreset[]>(() => {
    const s = this.snapshot();
    const phaseStart = s.dateDebut;
    const phaseEnd = s.dateFin;
    if (!phaseStart || !phaseEnd || phaseStart > phaseEnd) return [];

    const d15 = addDaysIso(phaseStart, 14);
    const d15End = d15 < phaseEnd ? d15 : phaseEnd;
    const d1mEnd = addMonthsEndIso(phaseStart, 1, phaseEnd);

    const list: CampaignSuggestionPreset[] = [
      { id: '15d', label: '15 premiers jours', startDate: phaseStart, endDate: d15End },
    ];
    if (d1mEnd > d15End) {
      list.push({ id: '1m', label: '1er mois', startDate: phaseStart, endDate: d1mEnd });
    }
    if (phaseEnd > d1mEnd || list.length === 1) {
      list.push({ id: 'full', label: 'Toute la phase', startDate: phaseStart, endDate: phaseEnd });
    }
    return list;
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
        this.cdr.markForCheck();
      });

      onCleanup(() => {
        valSub.unsubscribe();
        evtSub.unsubscribe();
      });
    });
  }

  protected getControlErrorMsg(fieldName: string, label: string): string | null {
    const ctrl = this.phaseForm().get(fieldName);
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label });
  }

  protected applyCampaignSuggestion(preset: CampaignSuggestionPreset): void {
    const group = this.phaseForm();
    group.patchValue({
      dateDebutInscription: preset.startDate,
      dateFinInscription: preset.endDate,
    });
    group.get('dateDebutInscription')?.markAsDirty();
    group.get('dateDebutInscription')?.markAsTouched();
    group.get('dateFinInscription')?.markAsDirty();
    group.get('dateFinInscription')?.markAsTouched();
  }

  protected applyCampaignDaysFromRegStart(days: number): void {
    const group = this.phaseForm();
    const s = this.snapshot();
    const regStart = s.dateDebutInscription;
    if (!regStart || !s.dateFin || days <= 0) return;

    const candidate = addDaysIso(regStart, days - 1);
    const clampedEnd = candidate < s.dateFin ? candidate : s.dateFin;
    if (clampedEnd < regStart) return;

    group.patchValue({ dateFinInscription: clampedEnd });
    group.get('dateFinInscription')?.markAsDirty();
    group.get('dateFinInscription')?.markAsTouched();
  }

  protected onClearCampaign(): void {
    const group = this.phaseForm();
    group.patchValue({ dateDebutInscription: null, dateFinInscription: null });
    group.markAsDirty();
  }

  protected onDelete(): void {
    this.delete.emit(this.index());
  }
}
