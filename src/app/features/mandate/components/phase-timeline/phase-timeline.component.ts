import {DecimalPipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  NgZone,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  LucideCircleAlert,
  LucideCircleCheck,
  LucideFlagTriangleLeft,
  LucideFlagTriangleRight,
  LucidePlus,
  LucideScissors,
} from '@lucide/angular';
import {
  addDaysIso,
  diffDaysInclusive,
  formatIsoDateUtc,
  formatShortFr,
  generateMonthTicks,
  parseIsoDateUtc,
  TimelineMonthTick,
} from '../../utils/mandate-date.utils';

const PHASE_TIMELINE_CLASSES: string[] = [
  'bg-indigo-600 hover:bg-indigo-700',
  'bg-sky-600 hover:bg-sky-700',
  'bg-violet-600 hover:bg-violet-700',
  'bg-slate-600 hover:bg-slate-700',
];

export interface TimelinePhase {
  id?: string;
  nom: string;
  dateDebut: string;
  dateFin: string;
  dateDebutInscription?: string;
  dateFinInscription?: string;
  status?: string;
  isValid: boolean;
  isOverlapping?: boolean;
  isOutsideMandate?: boolean;
  isDateOrderInvalid?: boolean;
}

export interface TimelineBoundaryUpdate {
  updates: {
    index: number;
    dateDebut?: string;
    dateFin?: string;
  }[];
}

interface TimelineSegment {
  type: 'phase' | 'gap';
  originalIndex?: number;
  name?: string;
  dateDebut: string;
  dateFin: string;
  startShort?: string;
  endShort?: string;
  durationDays: number;
  leftPct: number;
  widthPct: number;
  startOffset: number;
  endOffset: number;
  isValid?: boolean;
  isSelected?: boolean;
  blockClass?: string;
  inscriptionBar?: {
    leftPct: number;
    widthPct: number;
    label: string;
  } | null;
}

interface TimelineResizeHandle {
  id: string;
  kind: 'shared' | 'right-edge' | 'left-edge';
  leftPct: number;
  boundaryOffset: number;
  minOffset: number;
  maxOffset: number;
  leftIndex?: number;
  rightIndex?: number;
  ariaLabel: string;
}

interface TimelineComputedState {
  isValid: boolean;
  message: string;
  totalDays: number;
  coveredDays: number;
  gapDays: number;
  coveragePct: number;
  monthTicks: TimelineMonthTick[];
  todayPct: number | null;
  todayLabel: string;
  segments: TimelineSegment[];
  handles: TimelineResizeHandle[];
  startLabel: string;
  endLabel: string;
}

/**
 * Graduated interactive time-axis component for mandate phases.
 * Displays monthly graduations, "today" marker, phase blocks with embedded
 * registration campaign bars, clickable free slots, and draggable boundaries.
 */
@Component({
  selector: 'app-phase-timeline',
  imports: [
    DecimalPipe,
    LucideCircleCheck,
    LucideCircleAlert,
    LucideFlagTriangleRight,
    LucideFlagTriangleLeft,
    LucidePlus,
    LucideScissors,
  ],
  templateUrl: './phase-timeline.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-timeline.component.scss'],
})
export class PhaseTimelineComponent implements OnDestroy {
  readonly periodeMandatStartDate = input<string>('');
  readonly periodeMandatEndDate = input<string>('');
  readonly phases = input<TimelinePhase[]>([]);
  readonly interactive = input<boolean>(false);
  readonly selectedPhaseIndex = input<number | null>(null);

  readonly phaseSelect = output<number>();
  readonly gapClick = output<{ startDate: string; endDate: string }>();
  readonly phaseSplit = output<number>();
  readonly phaseRangeChange = output<TimelineBoundaryUpdate>();

  readonly trackContainer = viewChild<ElementRef<HTMLElement>>('trackContainer');
  readonly activeDragHandleId = signal<string | null>(null);

  private readonly ngZone = inject(NgZone);
  private cleanupDragListeners: (() => void) | null = null;

  protected readonly state = computed<TimelineComputedState>(() => {
    const startIso = this.periodeMandatStartDate();
    const endIso = this.periodeMandatEndDate();
    const startDate = parseIsoDateUtc(startIso);
    const endDate = parseIsoDateUtc(endIso);

    if (!startDate || !endDate) {
      return this.createInvalidState(
        'Définissez les dates de début et de fin du mandat pour afficher l’axe temporel.'
      );
    }

    const totalDays = diffDaysInclusive(startIso, endIso);
    if (totalDays <= 0) {
      return this.createInvalidState(
        'La date de début du mandat doit être antérieure ou égale à sa date de fin.'
      );
    }

    const monthTicks = generateMonthTicks(startIso, endIso);
    const now = new Date();
    const todayIso = formatIsoDateUtc(
      new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    );
    const todayPct =
      todayIso >= startIso && todayIso <= endIso
        ? ((diffDaysInclusive(startIso, todayIso) - 0.5) / totalDays) * 100
        : null;

    const indexed = this.phases()
      .map((phase, index) => ({ phase, originalIndex: index }))
      .filter(entry => Boolean(parseIsoDateUtc(entry.phase.dateDebut) && parseIsoDateUtc(entry.phase.dateFin)))
      .sort((a, b) => a.phase.dateDebut.localeCompare(b.phase.dateDebut));

    let hasOverlap = false;
    let hasOutsideMandate = false;
    let hasDateOrderInvalid = false;

    const segments: TimelineSegment[] = [];
    let currentOffset = 0;
    let coveredDays = 0;
    let gapDays = 0;

    for (const { phase, originalIndex } of indexed) {
      if (phase.isOverlapping) hasOverlap = true;
      if (phase.isOutsideMandate) hasOutsideMandate = true;
      if (phase.isDateOrderInvalid) hasDateOrderInvalid = true;

      if (phase.dateDebut > phase.dateFin) {
        hasDateOrderInvalid = true;
        continue;
      }

      if (phase.dateDebut < startIso || phase.dateFin > endIso) {
        hasOutsideMandate = true;
      }

      const clampedStart = phase.dateDebut < startIso ? startIso : phase.dateDebut;
      const clampedEnd = phase.dateFin > endIso ? endIso : phase.dateFin;
      const startOffset = Math.max(0, diffDaysInclusive(startIso, clampedStart) - 1);
      const endOffset = Math.min(totalDays, diffDaysInclusive(startIso, clampedEnd));
      const spanDays = Math.max(0, endOffset - startOffset);

      if (startOffset > currentOffset) {
        const gapSpan = startOffset - currentOffset;
        gapDays += gapSpan;
        segments.push({
          type: 'gap',
          dateDebut: addDaysIso(startIso, currentOffset),
          dateFin: addDaysIso(startIso, startOffset - 1),
          durationDays: gapSpan,
          leftPct: (currentOffset / totalDays) * 100,
          widthPct: (gapSpan / totalDays) * 100,
          startOffset: currentOffset,
          endOffset: startOffset,
        });
      }

      if (spanDays > 0) {
        if (startOffset < currentOffset) {
          hasOverlap = true;
        }
        coveredDays += Math.max(0, endOffset - Math.max(startOffset, currentOffset));
        segments.push({
          type: 'phase',
          originalIndex,
          name: phase.nom || `Phase ${originalIndex + 1}`,
          dateDebut: phase.dateDebut,
          dateFin: phase.dateFin,
          startShort: formatShortFr(phase.dateDebut),
          endShort: formatShortFr(phase.dateFin),
          durationDays: diffDaysInclusive(phase.dateDebut, phase.dateFin),
          leftPct: (startOffset / totalDays) * 100,
          widthPct: (spanDays / totalDays) * 100,
          startOffset,
          endOffset,
          isValid:
            phase.isValid &&
            !phase.isOverlapping &&
            !phase.isOutsideMandate &&
            !phase.isDateOrderInvalid,
          isSelected: this.selectedPhaseIndex() === originalIndex,
          blockClass:
            PHASE_TIMELINE_CLASSES[
              segments.filter(s => s.type === 'phase').length % PHASE_TIMELINE_CLASSES.length
            ],
          inscriptionBar: this.computeInscriptionBar(phase, phase.dateDebut, phase.dateFin),
        });
      }

      currentOffset = Math.max(currentOffset, endOffset);
    }

    if (currentOffset < totalDays) {
      const remaining = totalDays - currentOffset;
      gapDays += remaining;
      segments.push({
        type: 'gap',
        dateDebut: addDaysIso(startIso, currentOffset),
        dateFin: endIso,
        durationDays: remaining,
        leftPct: (currentOffset / totalDays) * 100,
        widthPct: (remaining / totalDays) * 100,
        startOffset: currentOffset,
        endOffset: totalDays,
      });
    }

    const handles = this.interactive()
      ? this.buildResizeHandles(segments, hasOverlap || hasOutsideMandate || hasDateOrderInvalid)
      : [];

    const phaseCount = this.phases().length;
    const coveragePct = Math.min(100, Math.round((coveredDays / totalDays) * 100));

    let isValid = true;
    let message = '';
    if (hasDateOrderInvalid) {
      isValid = false;
      message = 'Certaines phases ont une date de début postérieure à leur date de fin.';
    } else if (hasOutsideMandate) {
      isValid = false;
      message = 'Certaines phases dépassent les bornes temporelles du mandat.';
    } else if (hasOverlap) {
      isValid = false;
      message = 'Des phases se chevauchent — ajustez les bornes ou glissez la séparation.';
    } else if (phaseCount === 0) {
      message = 'Mandat vierge : choisissez un modèle rapide ou cliquez sur un créneau libre.';
    } else if (gapDays > 0) {
      message = `${phaseCount} phase${phaseCount > 1 ? 's' : ''} · ${coveredDays} j attribués, ${gapDays} j libres`;
    } else {
      message = `${phaseCount} phase${phaseCount > 1 ? 's' : ''} · 100 % des ${totalDays} jours couverts`;
    }

    return {
      isValid,
      message,
      totalDays,
      coveredDays,
      gapDays,
      coveragePct,
      monthTicks,
      todayPct,
      todayLabel: `Aujourd'hui (${formatShortFr(todayIso, false)})`,
      segments,
      handles,
      startLabel: formatShortFr(startIso),
      endLabel: formatShortFr(endIso),
    };
  });

  ngOnDestroy(): void {
    this.stopDragging();
  }

  protected onPhaseClick(seg: TimelineSegment): void {
    if (seg.originalIndex !== undefined) {
      this.phaseSelect.emit(seg.originalIndex);
    }
  }

  protected onGapClick(seg: TimelineSegment): void {
    if (!this.interactive()) return;
    this.gapClick.emit({ startDate: seg.dateDebut, endDate: seg.dateFin });
  }

  protected onSplitPhase(event: Event, index: number): void {
    event.stopPropagation();
    this.phaseSplit.emit(index);
  }

  protected startHandleDrag(handle: TimelineResizeHandle, event: PointerEvent): void {
    if (!this.interactive()) return;
    const trackEl = this.trackContainer()?.nativeElement;
    if (!trackEl) return;

    event.preventDefault();
    event.stopPropagation();

    const startIso = this.periodeMandatStartDate();
    const totalDays = this.state().totalDays;
    if (!startIso || totalDays <= 0) return;

    this.stopDragging();
    this.activeDragHandleId.set(handle.id);

    let lastEmittedOffset = handle.boundaryOffset;

    const onMove = (moveEvent: PointerEvent) => {
      const rect = trackEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (moveEvent.clientX - rect.left) / rect.width));
      const candidate = Math.max(
        handle.minOffset,
        Math.min(handle.maxOffset, Math.round(ratio * totalDays))
      );
      if (candidate !== lastEmittedOffset) {
        lastEmittedOffset = candidate;
        this.emitBoundaryUpdate(handle, candidate, startIso);
      }
    };

    const onUp = () => {
      this.stopDragging();
    };

    this.ngZone.runOutsideAngular(() => {
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
      this.cleanupDragListeners = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      };
    });
  }

  protected onHandleKeydown(handle: TimelineResizeHandle, event: KeyboardEvent): void {
    if (!this.interactive()) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const step = event.shiftKey ? 7 : 1;
    const delta = event.key === 'ArrowRight' ? step : -step;
    const nextOffset = Math.max(
      handle.minOffset,
      Math.min(handle.maxOffset, handle.boundaryOffset + delta)
    );
    if (nextOffset !== handle.boundaryOffset) {
      this.emitBoundaryUpdate(handle, nextOffset, this.periodeMandatStartDate());
    }
  }

  private emitBoundaryUpdate(
    handle: TimelineResizeHandle,
    boundaryOffset: number,
    mandateStartIso: string
  ): void {
    const updates: TimelineBoundaryUpdate['updates'] = [];
    if (handle.kind === 'shared' && handle.leftIndex !== undefined && handle.rightIndex !== undefined) {
      updates.push(
        { index: handle.leftIndex, dateFin: addDaysIso(mandateStartIso, boundaryOffset - 1) },
        { index: handle.rightIndex, dateDebut: addDaysIso(mandateStartIso, boundaryOffset) }
      );
    } else if (handle.kind === 'right-edge' && handle.leftIndex !== undefined) {
      updates.push({
        index: handle.leftIndex,
        dateFin: addDaysIso(mandateStartIso, boundaryOffset - 1),
      });
    } else if (handle.kind === 'left-edge' && handle.rightIndex !== undefined) {
      updates.push({
        index: handle.rightIndex,
        dateDebut: addDaysIso(mandateStartIso, boundaryOffset),
      });
    }

    if (updates.length > 0) {
      this.ngZone.run(() => {
        this.phaseRangeChange.emit({ updates });
      });
    }
  }

  private stopDragging(): void {
    this.activeDragHandleId.set(null);
    if (this.cleanupDragListeners) {
      this.cleanupDragListeners();
      this.cleanupDragListeners = null;
    }
  }

  private computeInscriptionBar(
    phase: TimelinePhase,
    phaseStart: string,
    phaseEnd: string
  ): TimelineSegment['inscriptionBar'] {
    if (!phase.dateDebutInscription || !phase.dateFinInscription) return null;
    if (phase.dateDebutInscription > phase.dateFinInscription) return null;
    const phaseDays = diffDaysInclusive(phaseStart, phaseEnd);
    if (phaseDays <= 0) return null;

    const clampedStart =
      phase.dateDebutInscription < phaseStart ? phaseStart : phase.dateDebutInscription;
    const clampedEnd = phase.dateFinInscription > phaseEnd ? phaseEnd : phase.dateFinInscription;
    if (clampedStart > phaseEnd || clampedEnd < phaseStart) return null;

    const startOffset = diffDaysInclusive(phaseStart, clampedStart) - 1;
    const spanDays = diffDaysInclusive(clampedStart, clampedEnd);

    return {
      leftPct: (startOffset / phaseDays) * 100,
      widthPct: Math.min(100, (spanDays / phaseDays) * 100),
      label: `Inscriptions : ${formatShortFr(phase.dateDebutInscription, false)} – ${formatShortFr(phase.dateFinInscription, false)} (${spanDays} j)`,
    };
  }

  private buildResizeHandles(
    segments: TimelineSegment[],
    hasErrors: boolean
  ): TimelineResizeHandle[] {
    if (hasErrors) return [];
    const handles: TimelineResizeHandle[] = [];

    for (let i = 0; i < segments.length - 1; i++) {
      const left = segments[i];
      const right = segments[i + 1];

      if (
        left.type === 'phase' &&
        right.type === 'phase' &&
        left.originalIndex !== undefined &&
        right.originalIndex !== undefined
      ) {
        const minOffset = left.startOffset + 1;
        const maxOffset = right.endOffset - 1;
        if (minOffset <= maxOffset) {
          handles.push({
            id: `shared-${left.originalIndex}-${right.originalIndex}`,
            kind: 'shared',
            leftPct: right.leftPct,
            boundaryOffset: left.endOffset,
            minOffset,
            maxOffset,
            leftIndex: left.originalIndex,
            rightIndex: right.originalIndex,
            ariaLabel: `Ajuster la séparation entre ${left.name} et ${right.name}`,
          });
        }
      } else if (left.type === 'phase' && right.type === 'gap' && left.originalIndex !== undefined) {
        const minOffset = left.startOffset + 1;
        const maxOffset = right.endOffset;
        if (minOffset <= maxOffset) {
          handles.push({
            id: `right-${left.originalIndex}`,
            kind: 'right-edge',
            leftPct: right.leftPct,
            boundaryOffset: left.endOffset,
            minOffset,
            maxOffset,
            leftIndex: left.originalIndex,
            ariaLabel: `Ajuster la fin de ${left.name}`,
          });
        }
      } else if (left.type === 'gap' && right.type === 'phase' && right.originalIndex !== undefined) {
        const minOffset = left.startOffset;
        const maxOffset = right.endOffset - 1;
        if (minOffset <= maxOffset) {
          handles.push({
            id: `left-${right.originalIndex}`,
            kind: 'left-edge',
            leftPct: right.leftPct,
            boundaryOffset: right.startOffset,
            minOffset,
            maxOffset,
            rightIndex: right.originalIndex,
            ariaLabel: `Ajuster le début de ${right.name}`,
          });
        }
      }
    }

    return handles;
  }

  private createInvalidState(message: string): TimelineComputedState {
    return {
      isValid: false,
      message,
      totalDays: 0,
      coveredDays: 0,
      gapDays: 0,
      coveragePct: 0,
      monthTicks: [],
      todayPct: null,
      todayLabel: '',
      segments: [],
      handles: [],
      startLabel: '—',
      endLabel: '—',
    };
  }
}
