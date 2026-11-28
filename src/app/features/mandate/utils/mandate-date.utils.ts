const MS_PER_DAY = 86_400_000;

const MONTHS_SHORT_FR = [
  'Jan',
  'Fév',
  'Mar',
  'Avr',
  'Mai',
  'Juin',
  'Juil',
  'Août',
  'Sept',
  'Oct',
  'Nov',
  'Déc',
];

export interface TimelineMonthTick {
  label: string;
  fullLabel: string;
  startIso: string;
  leftPct: number;
  widthPct: number;
  showLabel: boolean;
}

export interface TimelineGapSlot {
  startDate: string;
  endDate: string;
  durationDays: number;
}

export interface PhaseDraftRange {
  nom: string;
  dateDebut: string;
  dateFin: string;
  dateDebutInscription: string;
  dateFinInscription: string;
}

/**
 * Parses a YYYY-MM-DD string as a UTC midnight Date to avoid DST / timezone drift.
 */
export function parseIsoDateUtc(iso: string | null | undefined): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return d;
}

/**
 * Formats a UTC Date back to YYYY-MM-DD.
 */
export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes inclusive calendar days between two YYYY-MM-DD dates.
 */
export function diffDaysInclusive(startIso: string, endIso: string): number {
  const start = parseIsoDateUtc(startIso);
  const end = parseIsoDateUtc(endIso);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;
}

/**
 * Adds a signed number of days to an ISO date string.
 */
export function addDaysIso(iso: string, deltaDays: number): string {
  const d = parseIsoDateUtc(iso);
  if (!d) return iso;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatIsoDateUtc(d);
}

/**
 * Computes an inclusive end date N calendar months after startIso, clamped to maxIso.
 */
export function addMonthsEndIso(startIso: string, months: number, maxIso?: string): string {
  const start = parseIsoDateUtc(startIso);
  if (!start || months <= 0) return startIso;

  const targetMonthIndex = start.getUTCMonth() + months;
  const targetYear = start.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12;

  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(start.getUTCDate(), lastDayOfTargetMonth);
  const nextBoundary = new Date(Date.UTC(targetYear, normalizedMonth, clampedDay));
  nextBoundary.setUTCDate(nextBoundary.getUTCDate() - 1);

  let result = formatIsoDateUtc(nextBoundary);
  if (result < startIso) {
    result = startIso;
  }
  if (maxIso && result > maxIso) {
    return maxIso;
  }
  return result;
}

/**
 * Formats YYYY-MM-DD into a compact French label (e.g. "01 oct. 2025").
 */
export function formatShortFr(iso: string | null | undefined, withYear = true): string {
  const d = parseIsoDateUtc(iso);
  if (!d) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTHS_SHORT_FR[d.getUTCMonth()].toLowerCase();
  return withYear ? `${day} ${month}. ${d.getUTCFullYear()}` : `${day} ${month}.`;
}

/**
 * Generates proportional monthly graduation ticks within [startIso, endIso].
 */
export function generateMonthTicks(startIso: string, endIso: string): TimelineMonthTick[] {
  const start = parseIsoDateUtc(startIso);
  const end = parseIsoDateUtc(endIso);
  if (!start || !end || start > end) return [];

  const totalDays = diffDaysInclusive(startIso, endIso);
  if (totalDays <= 0) return [];

  const ticks: TimelineMonthTick[] = [];
  let cursor = new Date(start.getTime());

  while (cursor <= end) {
    const monthEnd = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0));
    const sliceEnd = monthEnd < end ? monthEnd : end;

    const sliceStartIso = formatIsoDateUtc(cursor);
    const sliceEndIso = formatIsoDateUtc(sliceEnd);
    const offsetDays = diffDaysInclusive(startIso, sliceStartIso) - 1;
    const spanDays = diffDaysInclusive(sliceStartIso, sliceEndIso);

    const widthPct = (spanDays / totalDays) * 100;
    ticks.push({
      label: MONTHS_SHORT_FR[cursor.getUTCMonth()],
      fullLabel: `${MONTHS_SHORT_FR[cursor.getUTCMonth()]} ${cursor.getUTCFullYear()}`,
      startIso: sliceStartIso,
      leftPct: (offsetDays / totalDays) * 100,
      widthPct,
      showLabel: widthPct >= 5.5,
    });

    cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
  }

  return ticks;
}

/**
 * Generates adaptive axis ticks (multi-year quarters, months, or weeks) for any range length.
 */
export function generateAdaptiveTicks(startIso: string, endIso: string): TimelineMonthTick[] {
  const start = parseIsoDateUtc(startIso);
  const end = parseIsoDateUtc(endIso);
  if (!start || !end || start > end) return [];

  const totalDays = diffDaysInclusive(startIso, endIso);
  if (totalDays <= 0) return [];

  if (totalDays > 540) {
    const ticks: TimelineMonthTick[] = [];
    let cursor = new Date(start.getTime());

    while (cursor <= end) {
      const qMonth = Math.floor(cursor.getUTCMonth() / 3) * 3;
      const quarterEnd = new Date(Date.UTC(cursor.getUTCFullYear(), qMonth + 3, 0));
      const sliceEnd = quarterEnd < end ? quarterEnd : end;

      const sliceStartIso = formatIsoDateUtc(cursor);
      const sliceEndIso = formatIsoDateUtc(sliceEnd);
      const offsetDays = diffDaysInclusive(startIso, sliceStartIso) - 1;
      const spanDays = diffDaysInclusive(sliceStartIso, sliceEndIso);
      const widthPct = (spanDays / totalDays) * 100;

      const shortYear = String(cursor.getUTCFullYear()).slice(-2);
      const monthLabel = MONTHS_SHORT_FR[cursor.getUTCMonth()];
      ticks.push({
        label: cursor.getUTCMonth() === 0 ? `${cursor.getUTCFullYear()}` : `${monthLabel} ${shortYear}`,
        fullLabel: `${monthLabel} ${cursor.getUTCFullYear()}`,
        startIso: sliceStartIso,
        leftPct: (offsetDays / totalDays) * 100,
        widthPct,
        showLabel: widthPct >= 5.5,
      });

      cursor = new Date(Date.UTC(cursor.getUTCFullYear(), qMonth + 3, 1));
    }
    return ticks;
  }

  if (totalDays < 65) {
    const ticks: TimelineMonthTick[] = [];
    const stepDays = totalDays <= 16 ? 3 : 7;
    let cursorIso = startIso;

    while (cursorIso <= endIso) {
      const candidateEnd = addDaysIso(cursorIso, stepDays - 1);
      const sliceEndIso = candidateEnd < endIso ? candidateEnd : endIso;
      const offsetDays = diffDaysInclusive(startIso, cursorIso) - 1;
      const spanDays = diffDaysInclusive(cursorIso, sliceEndIso);
      const widthPct = (spanDays / totalDays) * 100;
      const short = formatShortFr(cursorIso, false);

      ticks.push({
        label: short,
        fullLabel: formatShortFr(cursorIso, true),
        startIso: cursorIso,
        leftPct: (offsetDays / totalDays) * 100,
        widthPct,
        showLabel: widthPct >= 9,
      });

      cursorIso = addDaysIso(sliceEndIso, 1);
    }
    return ticks;
  }

  return generateMonthTicks(startIso, endIso);
}

/**
 * Generates N equal contiguous phases across [startIso, endIso] matching backend math.
 */
export function generateEqualPhasesDraft(
  startIso: string,
  endIso: string,
  count: number
): PhaseDraftRange[] {
  const totalDays = diffDaysInclusive(startIso, endIso);
  if (totalDays <= 0 || count <= 0) return [];

  const effectiveCount = Math.min(count, totalDays);
  const baseDuration = Math.floor(totalDays / effectiveCount);
  const remainder = totalDays % effectiveCount;

  const phases: PhaseDraftRange[] = [];
  let cursor = startIso;

  const getPhaseLabel = (index: number, total: number): string => {
    if (total === 1) return 'Phase unique';
    if (total === 2) return `Semestre ${index + 1}`;
    if (total === 3) return `Trimestre ${index + 1}`;
    return `Phase ${index + 1}`;
  };

  for (let i = 0; i < effectiveCount; i++) {
    const duration = baseDuration + (i === 0 ? remainder : 0);
    let phaseEnd = addDaysIso(cursor, duration - 1);
    if (i === effectiveCount - 1 || phaseEnd > endIso) {
      phaseEnd = endIso;
    }

    phases.push({
      nom: getPhaseLabel(i, effectiveCount),
      dateDebut: cursor,
      dateFin: phaseEnd,
      dateDebutInscription: cursor,
      dateFinInscription: addMonthsEndIso(cursor, 1, phaseEnd),
    });

    cursor = addDaysIso(phaseEnd, 1);
  }

  return phases;
}

/**
 * Finds all unassigned chronological gaps inside [mandateStartIso, mandateEndIso].
 */
export function findGapSlots(
  mandateStartIso: string,
  mandateEndIso: string,
  phases: { dateDebut: string; dateFin: string }[]
): TimelineGapSlot[] {
  const totalDays = diffDaysInclusive(mandateStartIso, mandateEndIso);
  if (totalDays <= 0) return [];

  const validSorted = phases
    .filter(p => Boolean(parseIsoDateUtc(p.dateDebut) && parseIsoDateUtc(p.dateFin)))
    .filter(p => p.dateDebut <= p.dateFin)
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));

  const gaps: TimelineGapSlot[] = [];
  let cursor = mandateStartIso;

  for (const phase of validSorted) {
    const clippedStart = phase.dateDebut < mandateStartIso ? mandateStartIso : phase.dateDebut;
    const clippedEnd = phase.dateFin > mandateEndIso ? mandateEndIso : phase.dateFin;
    if (clippedStart > mandateEndIso || clippedEnd < mandateStartIso) continue;

    if (clippedStart > cursor) {
      const gapEnd = addDaysIso(clippedStart, -1);
      gaps.push({
        startDate: cursor,
        endDate: gapEnd,
        durationDays: diffDaysInclusive(cursor, gapEnd),
      });
    }
    const afterEnd = addDaysIso(clippedEnd, 1);
    if (afterEnd > cursor) {
      cursor = afterEnd;
    }
  }

  if (cursor <= mandateEndIso) {
    gaps.push({
      startDate: cursor,
      endDate: mandateEndIso,
      durationDays: diffDaysInclusive(cursor, mandateEndIso),
    });
  }

  return gaps;
}
