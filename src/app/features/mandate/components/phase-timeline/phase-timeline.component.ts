import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { LucideCircleAlert, LucideCircleCheck } from '@lucide/angular';

export interface TimelinePhase {
  nom: string;
  dateDebut: string;
  dateFin: string;
  isValid: boolean;
  isOverlapping?: boolean;
  isOutsideMandate?: boolean;
  isDateOrderInvalid?: boolean;
}

@Component({
  selector: 'app-phase-timeline',
  imports: [DecimalPipe, LucideCircleCheck, LucideCircleAlert],
  templateUrl: './phase-timeline.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-timeline.component.scss'],
})
export class PhaseTimelineComponent implements OnInit, OnChanges {
  @Input() periodeMandatStartDate = '';
  @Input() periodeMandatEndDate = '';
  @Input() phases: TimelinePhase[] = [];

  timelineSegments: {
    type: 'phase' | 'gap';
    name?: string;
    duration: number;
    width: number;
    isValid?: boolean;
  }[] = [];
  totalPeriodeMandatDurationDays = 0;
  timelineMessage = '';
  isTimelineValid = true;

  ngOnInit(): void {
    this.calculateTimeline();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['periodeMandatStartDate'] || changes['periodeMandatEndDate'] || changes['phases']) {
      this.calculateTimeline();
    }
  }

  private calculateTimeline(): void {
    if (!this.periodeMandatStartDate || !this.periodeMandatEndDate) {
      this.timelineSegments = [];
      this.timelineMessage = 'Veuillez définir les dates de début et de fin de la période de mandat.';
      this.isTimelineValid = false;
      return;
    }

    const periodeMandatStart = new Date(this.periodeMandatStartDate);
    const periodeMandatEnd = new Date(this.periodeMandatEndDate);

    if (periodeMandatStart > periodeMandatEnd) {
      this.timelineSegments = [];
      this.timelineMessage = 'La date de début de la période de mandat doit être antérieure à la date de fin.';
      this.isTimelineValid = false;
      return;
    }

    this.totalPeriodeMandatDurationDays =
      (periodeMandatEnd.getTime() - periodeMandatStart.getTime()) / (1000 * 3600 * 24);

    if (this.totalPeriodeMandatDurationDays <= 0) {
      this.timelineSegments = [];
      this.timelineMessage = 'La durée de la période de mandat doit être positive.';
      this.isTimelineValid = false;
      return;
    }

    const sortedPhases = [...this.phases].sort(
      (a, b) => new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime()
    );

    this.timelineSegments = [];
    let currentPosition = 0;
    this.isTimelineValid = true;

    let hasOverlap = false;
    let hasPhaseOutsideMandate = false;
    let hasPhaseDateOrderInvalid = false;

    for (const phase of sortedPhases) {
      if (!phase.dateDebut || !phase.dateFin) continue;
      const phaseStart = new Date(phase.dateDebut);
      const phaseEnd = new Date(phase.dateFin);

      const phaseStartDays = (phaseStart.getTime() - periodeMandatStart.getTime()) / (1000 * 3600 * 24);
      const phaseEndDays = (phaseEnd.getTime() - periodeMandatStart.getTime()) / (1000 * 3600 * 24);
      const phaseDuration = phaseEndDays - phaseStartDays;

      if (phase.isOverlapping) hasOverlap = true;
      if (phase.isOutsideMandate) hasPhaseOutsideMandate = true;
      if (phase.isDateOrderInvalid) hasPhaseDateOrderInvalid = true;

      if (phaseStartDays > currentPosition) {
        const gapDuration = phaseStartDays - currentPosition;
        this.timelineSegments.push({
          type: 'gap',
          duration: gapDuration,
          width: (gapDuration / this.totalPeriodeMandatDurationDays) * 100,
        });
      }

      if (phaseDuration > 0) {
        this.timelineSegments.push({
          type: 'phase',
          name: phase.nom,
          duration: phaseDuration,
          width: (phaseDuration / this.totalPeriodeMandatDurationDays) * 100,
          isValid:
            phase.isValid &&
            !phase.isOverlapping &&
            !phase.isOutsideMandate &&
            !phase.isDateOrderInvalid,
        });
      } else {
        hasPhaseDateOrderInvalid = true;
      }

      currentPosition = Math.max(currentPosition, phaseEndDays);
    }

    if (currentPosition < this.totalPeriodeMandatDurationDays) {
      const remainingGap = this.totalPeriodeMandatDurationDays - currentPosition;
      this.timelineSegments.push({
        type: 'gap',
        duration: remainingGap,
        width: (remainingGap / this.totalPeriodeMandatDurationDays) * 100,
      });
    }

    if (hasPhaseDateOrderInvalid) {
      this.timelineMessage = 'Certaines phases ont une date de début postérieure à leur date de fin.';
      this.isTimelineValid = false;
    } else if (hasPhaseOutsideMandate) {
      this.timelineMessage = 'Certaines phases dépassent les limites de la période de mandat.';
      this.isTimelineValid = false;
    } else if (hasOverlap) {
      this.timelineMessage = 'Des phases se chevauchent.';
      this.isTimelineValid = false;
    } else if (this.phases.length === 0) {
      this.timelineMessage = 'Aucune phase planifiée sur cette période.';
    } else {
      this.timelineMessage = `${this.phases.length} phase${this.phases.length > 1 ? 's' : ''} planifiée${this.phases.length > 1 ? 's' : ''} sur ${Math.round(this.totalPeriodeMandatDurationDays)} jours.`;
    }
  }

  public dateArrayToString(dateArray: [number, number, number]): string {
    const [year, month, day] = dateArray;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}
