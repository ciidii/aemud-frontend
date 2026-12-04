import {BreakpointObserver} from '@angular/cdk/layout';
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
import {toSignal} from '@angular/core/rxjs-interop';
import {LucideCalendar, LucideChevronDown, LucideChevronUp, LucideCircleAlert, LucideX,} from '@lucide/angular';
import {map} from 'rxjs';
import {UiControlDirective} from '../../../../shared/ui';
import {
  addDaysIso,
  diffDaysInclusive,
  formatIsoDateUtc,
  formatShortFr,
  generateAdaptiveTicks,
  parseIsoDateUtc,
  TimelineMonthTick,
} from '../../utils/mandate-date.utils';

export interface TimelineOccupiedRange {
  id?: string;
  label: string;
  startDate: string;
  endDate: string;
}

export interface TimelineRangePreset {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
}

interface ComputedOccupiedSegment {
  label: string;
  tooltip: string;
  leftPct: number;
  widthPct: number;
}

interface ComputedSelection {
  hasSelection: boolean;
  startDate: string;
  endDate: string;
  startOffset: number;
  endOffset: number;
  leftPct: number;
  widthPct: number;
  rightPct: number;
  durationDays: number;
  rangeLabel: string;
  startShort: string;
  endShort: string;
}

/**
 * Reusable interactive timeline date-range selector.
 * Lets users visually position start/end dates or shift a whole range within
 * a graduated parent horizon, while keeping optional exact date inputs in sync.
 */
@Component({
  selector: 'app-timeline-range-picker',
  imports: [
    UiControlDirective,
    LucideCalendar,
    LucideChevronDown,
    LucideChevronUp,
    LucideCircleAlert,
    LucideX,
  ],
  templateUrl: './timeline-range-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineRangePickerComponent implements OnDestroy {
  readonly minDate = input.required<string>();
  readonly maxDate = input.required<string>();
  readonly startDate = input<string | null>('');
  readonly endDate = input<string | null>('');
  readonly occupiedRanges = input<readonly TimelineOccupiedRange[]>([]);
  readonly presets = input<readonly TimelineRangePreset[]>([]);
  readonly mode = input<'range' | 'end-only'>('range');
  readonly accent = input<'brand' | 'gold'>('brand');
  readonly title = input<string>('');
  readonly emptyLabel = input<string>('Aucune plage sélectionnée');
  readonly allowClear = input<boolean>(false);
  readonly startInputId = input<string>('');
  readonly endInputId = input<string>('');

  readonly rangeChange = output<{ startDate: string; endDate: string }>();
  readonly rangeClear = output<void>();

  readonly trackRef = viewChild<ElementRef<HTMLElement>>('trackRef');
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 767.98px)').pipe(map(state => state.matches)),
    {initialValue: this.breakpointObserver.isMatched('(max-width: 767.98px)')}
  );
  private readonly exactInputsUserOverride = signal<boolean | null>(null);
  readonly showExactInputs = computed(() => this.exactInputsUserOverride() ?? this.isMobile());
  readonly activeDragKind = signal<'start' | 'end' | 'move' | null>(null);

  private readonly ngZone = inject(NgZone);
  private cleanupListeners: (() => void) | null = null;

  protected readonly viewState = computed(() => {
    const minIso = this.minDate();
    const maxIso = this.maxDate();
    const validContext = Boolean(parseIsoDateUtc(minIso) && parseIsoDateUtc(maxIso) && minIso <= maxIso);
    const totalDays = validContext ? diffDaysInclusive(minIso, maxIso) : 0;

    if (!validContext || totalDays <= 0) {
      return {
        validContext: false,
        totalDays: 0,
        ticks: [] as TimelineMonthTick[],
        todayPct: null as number | null,
        todayLabel: '',
        occupied: [] as ComputedOccupiedSegment[],
        selection: {
          hasSelection: false,
          startDate: '',
          endDate: '',
          startOffset: 0,
          endOffset: 0,
          leftPct: 0,
          widthPct: 0,
          rightPct: 0,
          durationDays: 0,
          rangeLabel: '',
          startShort: '',
          endShort: '',
        } satisfies ComputedSelection,
        overlapLabel: null as string | null,
        minShort: '—',
        maxShort: '—',
      };
    }

    const ticks = generateAdaptiveTicks(minIso, maxIso);
    const now = new Date();
    const todayIso = formatIsoDateUtc(
      new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    );
    const todayPct =
      todayIso >= minIso && todayIso <= maxIso
        ? ((diffDaysInclusive(minIso, todayIso) - 0.5) / totalDays) * 100
        : null;

    const occupied: ComputedOccupiedSegment[] = [];
    for (const occ of this.occupiedRanges()) {
      if (!parseIsoDateUtc(occ.startDate) || !parseIsoDateUtc(occ.endDate) || occ.startDate > occ.endDate) {
        continue;
      }
      if (occ.endDate < minIso || occ.startDate > maxIso) continue;
      const cStart = occ.startDate < minIso ? minIso : occ.startDate;
      const cEnd = occ.endDate > maxIso ? maxIso : occ.endDate;
      const startOff = diffDaysInclusive(minIso, cStart) - 1;
      const span = diffDaysInclusive(cStart, cEnd);
      occupied.push({
        label: occ.label,
        tooltip: `${occ.label} (${formatShortFr(occ.startDate)} → ${formatShortFr(occ.endDate)})`,
        leftPct: (startOff / totalDays) * 100,
        widthPct: (span / totalDays) * 100,
      });
    }

    const rawStart = this.startDate() ?? '';
    const rawEnd = this.endDate() ?? '';
    const hasSelection = Boolean(
      parseIsoDateUtc(rawStart) && parseIsoDateUtc(rawEnd) && rawStart <= rawEnd
    );

    let selection: ComputedSelection = {
      hasSelection: false,
      startDate: rawStart,
      endDate: rawEnd,
      startOffset: 0,
      endOffset: 0,
      leftPct: 0,
      widthPct: 0,
      rightPct: 0,
      durationDays: 0,
      rangeLabel: '',
      startShort: '',
      endShort: '',
    };

    let overlapLabel: string | null = null;

    if (hasSelection) {
      const clampedStart = rawStart < minIso ? minIso : rawStart > maxIso ? maxIso : rawStart;
      const clampedEnd = rawEnd > maxIso ? maxIso : rawEnd < minIso ? minIso : rawEnd;
      const startOffset = Math.max(0, diffDaysInclusive(minIso, clampedStart) - 1);
      const endOffset = Math.max(startOffset, diffDaysInclusive(minIso, clampedEnd) - 1);
      const visibleSpan = endOffset - startOffset + 1;
      const leftPct = (startOffset / totalDays) * 100;
      const widthPct = (visibleSpan / totalDays) * 100;

      selection = {
        hasSelection: true,
        startDate: rawStart,
        endDate: rawEnd,
        startOffset,
        endOffset,
        leftPct,
        widthPct,
        rightPct: leftPct + widthPct,
        durationDays: diffDaysInclusive(rawStart, rawEnd),
        rangeLabel: `${formatShortFr(rawStart)} → ${formatShortFr(rawEnd)}`,
        startShort: formatShortFr(rawStart, totalDays < 370 ? false : true),
        endShort: formatShortFr(rawEnd, totalDays < 370 ? false : true),
      };

      const conflict = this.occupiedRanges().find(
        occ =>
          Boolean(parseIsoDateUtc(occ.startDate) && parseIsoDateUtc(occ.endDate)) &&
          rawStart <= occ.endDate &&
          occ.startDate <= rawEnd
      );
      overlapLabel = conflict ? conflict.label : null;
    }

    return {
      validContext: true,
      totalDays,
      ticks,
      todayPct,
      todayLabel: `Aujourd'hui (${formatShortFr(todayIso, false)})`,
      occupied,
      selection,
      overlapLabel,
      minShort: formatShortFr(minIso),
      maxShort: formatShortFr(maxIso),
    };
  });

  ngOnDestroy(): void {
    this.stopDrag();
  }

  protected toggleExactInputs(): void {
    this.exactInputsUserOverride.set(!this.showExactInputs());
  }

  protected applyPreset(preset: TimelineRangePreset): void {
    this.rangeChange.emit({ startDate: preset.startDate, endDate: preset.endDate });
  }

  protected clearSelection(): void {
    this.rangeClear.emit();
  }

  protected onTrackEmptyClick(event: MouseEvent): void {
    const s = this.viewState();
    if (!s.validContext || s.selection.hasSelection) return;
    const trackEl = this.trackRef()?.nativeElement;
    if (!trackEl) return;

    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;

    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const clickOffset = Math.min(s.totalDays - 1, Math.max(0, Math.floor(ratio * s.totalDays)));
    const startIso = addDaysIso(this.minDate(), clickOffset);

    const defaultSpan = Math.max(1, Math.min(30, Math.ceil(s.totalDays * 0.25)));
    const candidateEnd = addDaysIso(startIso, defaultSpan - 1);
    const maxIso = this.maxDate();
    const endIso = candidateEnd > maxIso ? maxIso : candidateEnd;

    this.rangeChange.emit({ startDate: startIso, endDate: endIso });
  }

  protected startDrag(kind: 'start' | 'end' | 'move', event: PointerEvent): void {
    const s = this.viewState();
    if (!s.validContext || !s.selection.hasSelection) return;
    if (this.mode() === 'end-only' && kind !== 'end') return;

    const trackEl = this.trackRef()?.nativeElement;
    if (!trackEl) return;

    event.preventDefault();
    event.stopPropagation();

    this.stopDrag();
    this.activeDragKind.set(kind);

    const minIso = this.minDate();
    const totalDays = s.totalDays;
    const initStart = s.selection.startOffset;
    const initEnd = s.selection.endOffset;
    const span = initEnd - initStart;

    const startRect = trackEl.getBoundingClientRect();
    const pointerInitRatio =
      startRect.width > 0 ? (event.clientX - startRect.left) / startRect.width : 0;
    const grabOffset = Math.round(pointerInitRatio * (totalDays - 1)) - initStart;

    let lastStart = initStart;
    let lastEnd = initEnd;

    const onMove = (moveEvent: PointerEvent) => {
      const rect = trackEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (moveEvent.clientX - rect.left) / rect.width));
      const dayAtPointer = Math.max(0, Math.min(totalDays - 1, Math.round(ratio * (totalDays - 1))));

      let nextStart = initStart;
      let nextEnd = initEnd;

      if (kind === 'start') {
        nextStart = Math.max(0, Math.min(initEnd, dayAtPointer));
      } else if (kind === 'end') {
        nextEnd = Math.max(initStart, Math.min(totalDays - 1, dayAtPointer));
      } else {
        nextStart = Math.max(0, Math.min(totalDays - 1 - span, dayAtPointer - grabOffset));
        nextEnd = nextStart + span;
      }

      if (nextStart !== lastStart || nextEnd !== lastEnd) {
        lastStart = nextStart;
        lastEnd = nextEnd;
        this.ngZone.run(() => {
          this.rangeChange.emit({
            startDate: addDaysIso(minIso, nextStart),
            endDate: addDaysIso(minIso, nextEnd),
          });
        });
      }
    };

    const onUp = () => {
      this.stopDrag();
    };

    this.ngZone.runOutsideAngular(() => {
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
      this.cleanupListeners = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      };
    });
  }

  protected onHandleKeydown(kind: 'start' | 'end', event: KeyboardEvent): void {
    const s = this.viewState();
    if (!s.validContext || !s.selection.hasSelection) return;
    if (this.mode() === 'end-only' && kind === 'start') return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const step = event.shiftKey ? 7 : 1;
    const delta = event.key === 'ArrowRight' ? step : -step;
    const minIso = this.minDate();

    let nextStart = s.selection.startOffset;
    let nextEnd = s.selection.endOffset;

    if (kind === 'start') {
      nextStart = Math.max(0, Math.min(nextEnd, nextStart + delta));
    } else {
      nextEnd = Math.max(nextStart, Math.min(s.totalDays - 1, nextEnd + delta));
    }

    if (nextStart !== s.selection.startOffset || nextEnd !== s.selection.endOffset) {
      this.rangeChange.emit({
        startDate: addDaysIso(minIso, nextStart),
        endDate: addDaysIso(minIso, nextEnd),
      });
    }
  }

  protected onExactStartInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!value) {
      if (this.allowClear()) {
        this.rangeClear.emit();
      }
      return;
    }
    const currentEnd = this.endDate() || value;
    const nextEnd = value > currentEnd ? value : currentEnd;
    this.rangeChange.emit({ startDate: value, endDate: nextEnd });
  }

  protected onExactEndInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!value) {
      if (this.allowClear()) {
        this.rangeClear.emit();
      }
      return;
    }
    const currentStart = this.startDate() || value;
    const nextStart = value < currentStart ? value : currentStart;
    this.rangeChange.emit({ startDate: nextStart, endDate: value });
  }

  private stopDrag(): void {
    this.activeDragKind.set(null);
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
  }
}
