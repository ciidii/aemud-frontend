import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArchive,
  LucideArrowLeft,
  LucideCalendarPlus,
  LucideCalendarRange,
  LucideCheck,
  LucideCheckCircle2,
  LucideClock,
  LucideInfo,
  LucideLayers,
  LucideLock,
  LucideMegaphone,
  LucidePencil,
  LucidePlus,
  LucideTrash,
  LucideZap,
} from '@lucide/angular';
import { catchError, finalize, map, of } from 'rxjs';
import { ArrayDatePipe } from '../../../../core/pipes/array-data.pipe';
import { AppStateService } from '../../../../core/services/app-state.service';
import { SessionService } from '../../../../core/services/session.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../../../shared/ui';
import { PhaseTimelineComponent, TimelinePhase } from '../../components/phase-timeline/phase-timeline.component';
import { MandateModel, MandateStatus, PeriodeMandatDto } from '../../models/mandate.model';
import { PhaseModel } from '../../models/phase.model';
import { MandateHttpService } from '../../services/mandate-http.service';
import { ClosePhaseRequest, PhaseHttpService } from '../../services/phase-http.service';
import {
  addDaysIso,
  diffDaysInclusive,
  formatIsoDateUtc,
  formatShortFr,
} from '../../utils/mandate-date.utils';

export type MandatJourneyItem =
  | {
      kind: 'phase';
      phase: PhaseModel;
      phaseIndex: number;
      startIso: string;
      endIso: string;
      dateRangeLabel: string;
      totalDays: number;
      elapsedDays: number;
      remainingDays: number;
      progressPct: number;
      temporalState: 'past' | 'current' | 'upcoming';
      temporalHint: string;
      campaignOpen: boolean;
      campaignDays: number;
    }
  | {
      kind: 'gap';
      startDate: string;
      endDate: string;
      dateRangeLabel: string;
      durationDays: number;
    };

@Component({
  selector: 'app-periode-mandat-detail',
  imports: [
    RouterLink,
    FormsModule,
    DatePipe,
    PhaseTimelineComponent,
    ArrayDatePipe,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiCalloutComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiEmptyStateComponent,
    UiDialogShellComponent,
    UiFormFieldComponent,
    LucideArrowLeft,
    LucideCalendarRange,
    LucideCalendarPlus,
    LucideClock,
    LucideLayers,
    LucideZap,
    LucideArchive,
    LucidePencil,
    LucidePlus,
    LucideTrash,
    LucideMegaphone,
    LucideLock,
    LucideInfo,
    LucideCheck,
    LucideCheckCircle2,
  ],
  templateUrl: './periode-mandat-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./periode-mandat-detail.component.scss'],
})
export class PeriodeMandatDetailComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  readonly isGlobalScope = this.sessionService.isGlobalScope();
  readonly periodeMandat = signal<MandateModel | null>(null);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly mandatId = signal<string | null>(null);

  readonly isActivating = signal(false);
  readonly isUpdatingStatus = signal(false);
  readonly isDeleting = signal(false);

  // Delete modal
  readonly isDeleteModalOpen = signal(false);

  // Open Campaign dialog
  readonly isCampaignModalOpen = signal(false);
  readonly selectedPhaseForCampaign = signal<PhaseModel | null>(null);
  readonly campaignStartDate = signal('');
  readonly campaignEndDate = signal('');
  readonly isSubmittingCampaign = signal(false);

  // Prolong Campaign dialog
  readonly isProlongModalOpen = signal(false);
  readonly selectedPhaseForProlong = signal<PhaseModel | null>(null);
  readonly prolongEndDate = signal('');
  readonly prolongMotif = signal('');
  readonly isSubmittingProlong = signal(false);

  // Close Phase & Transition dialog (Rolling Phases)
  readonly isClosePhaseModalOpen = signal(false);
  readonly selectedPhaseToClose = signal<PhaseModel | null>(null);
  readonly closePhaseAutoNext = signal(true);
  readonly nextPhaseName = signal('');
  readonly nextPhaseStartDate = signal('');
  readonly nextPhaseEndDate = signal('');
  readonly nextPhaseRegStartDate = signal('');
  readonly nextPhaseRegEndDate = signal('');
  readonly isClosingPhase = signal(false);
  readonly selectedPhaseIndex = signal<number | null>(null);

  readonly existingNextPhaseForClose = computed<PhaseModel | null>(() => {
    const closing = this.selectedPhaseToClose();
    const mandat = this.periodeMandat();
    if (!closing || !mandat?.phases) return null;
    const closingEnd = this.dateArrayToString(closing.dateFin);
    return (
      mandat.phases.find(
        p => p.id !== closing.id && this.dateArrayToString(p.dateDebut) > closingEnd && p.status !== 'CLOSED'
      ) ?? null
    );
  });

  readonly suggestedNextStartDate = computed<string>(() => {
    const closing = this.selectedPhaseToClose();
    if (!closing?.dateFin) return '';
    const d = new Date(this.dateArrayToString(closing.dateFin));
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  });

  readonly hasRemainingMandateTime = computed<boolean>(() => {
    const mandat = this.periodeMandat();
    const nextStart = this.suggestedNextStartDate();
    if (!mandat?.dateFin || !nextStart) return false;
    return nextStart <= this.dateArrayToString(mandat.dateFin);
  });

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Mandats', link: '/mandats/list' },
    { label: this.periodeMandat()?.nom ?? 'Détails' },
  ]);

  readonly sortedPhases = computed<PhaseModel[]>(() => {
    const mandat = this.periodeMandat();
    if (!mandat?.phases) return [];
    return [...mandat.phases].sort((a, b) =>
      this.dateArrayToString(a.dateDebut).localeCompare(this.dateArrayToString(b.dateDebut))
    );
  });

  readonly timelinePhases = computed<TimelinePhase[]>(() => {
    return this.sortedPhases().map(p => ({
      id: p.id,
      nom: p.nom,
      dateDebut: this.dateArrayToString(p.dateDebut),
      dateFin: this.dateArrayToString(p.dateFin),
      dateDebutInscription: p.dateDebutInscription
        ? this.dateArrayToString(p.dateDebutInscription)
        : undefined,
      dateFinInscription: p.dateFinInscription
        ? this.dateArrayToString(p.dateFinInscription)
        : undefined,
      status: p.status,
      isValid: true,
    }));
  });

  readonly journeyItems = computed<MandatJourneyItem[]>(() => {
    const mandat = this.periodeMandat();
    if (!mandat) return [];

    const mandateStart = this.dateArrayToString(mandat.dateDebut);
    const mandateEnd = this.dateArrayToString(mandat.dateFin);
    if (!mandateStart || !mandateEnd) return [];

    const now = new Date();
    const todayIso = formatIsoDateUtc(
      new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    );

    const items: MandatJourneyItem[] = [];
    let cursor = mandateStart;

    this.sortedPhases().forEach((phase, index) => {
      const startIso = this.dateArrayToString(phase.dateDebut);
      const endIso = this.dateArrayToString(phase.dateFin);
      if (!startIso || !endIso) return;

      if (startIso > cursor && cursor <= mandateEnd) {
        const gapEnd = addDaysIso(startIso, -1);
        const boundedGapEnd = gapEnd > mandateEnd ? mandateEnd : gapEnd;
        if (boundedGapEnd >= cursor) {
          items.push({
            kind: 'gap',
            startDate: cursor,
            endDate: boundedGapEnd,
            dateRangeLabel: `${formatShortFr(cursor, false)} → ${formatShortFr(boundedGapEnd, false)}`,
            durationDays: diffDaysInclusive(cursor, boundedGapEnd),
          });
        }
      }

      const totalDays = Math.max(1, diffDaysInclusive(startIso, endIso));
      const isClosedStatus = phase.status === 'CLOSED' || phase.status === 'PASSED';

      let temporalState: 'past' | 'current' | 'upcoming' = 'upcoming';
      let elapsedDays = 0;
      let remainingDays = totalDays;
      let progressPct = 0;
      let temporalHint = 'Planifiée';

      if (isClosedStatus || todayIso > endIso) {
        temporalState = 'past';
        elapsedDays = totalDays;
        remainingDays = 0;
        progressPct = 100;
        temporalHint = isClosedStatus ? 'Clôturée' : 'Période achevée';
      } else if (
        (todayIso >= startIso && todayIso <= endIso) ||
        phase.status === 'CURRENT' ||
        phase.status === 'EXTENDED'
      ) {
        temporalState = 'current';
        elapsedDays = Math.min(totalDays, Math.max(1, diffDaysInclusive(startIso, todayIso)));
        remainingDays = Math.max(0, totalDays - elapsedDays);
        progressPct = Math.round((elapsedDays / totalDays) * 100);
        temporalHint = `J+${elapsedDays} / ${totalDays} j · reste ${remainingDays} j`;
      } else {
        temporalState = 'upcoming';
        const daysBefore = Math.max(1, diffDaysInclusive(todayIso, startIso) - 1);
        temporalHint = `Démarre dans ${daysBefore} j`;
      }

      const regStart = phase.dateDebutInscription
        ? this.dateArrayToString(phase.dateDebutInscription)
        : '';
      const regEnd = phase.dateFinInscription
        ? this.dateArrayToString(phase.dateFinInscription)
        : '';
      const campaignDays =
        regStart && regEnd && regStart <= regEnd ? diffDaysInclusive(regStart, regEnd) : 0;

      items.push({
        kind: 'phase',
        phase,
        phaseIndex: index,
        startIso,
        endIso,
        dateRangeLabel: `${formatShortFr(startIso)} → ${formatShortFr(endIso)}`,
        totalDays,
        elapsedDays,
        remainingDays,
        progressPct,
        temporalState,
        temporalHint,
        campaignOpen: this.isCampaignOpen(phase),
        campaignDays,
      });

      const afterEnd = addDaysIso(endIso, 1);
      if (afterEnd > cursor) {
        cursor = afterEnd;
      }
    });

    if (cursor <= mandateEnd) {
      items.push({
        kind: 'gap',
        startDate: cursor,
        endDate: mandateEnd,
        dateRangeLabel: `${formatShortFr(cursor, false)} → ${formatShortFr(mandateEnd, false)}`,
        durationDays: diffDaysInclusive(cursor, mandateEnd),
      });
    }

    return items;
  });

  readonly mandateTimeStats = computed(() => {
    const mandat = this.periodeMandat();
    if (!mandat) {
      return {
        totalDays: 0,
        elapsedDays: 0,
        remainingDays: 0,
        progressPct: 0,
        gapCount: 0,
        gapDaysTotal: 0,
      };
    }

    const start = this.dateArrayToString(mandat.dateDebut);
    const end = this.dateArrayToString(mandat.dateFin);
    const totalDays = start && end ? Math.max(0, diffDaysInclusive(start, end)) : 0;

    const now = new Date();
    const todayIso = formatIsoDateUtc(
      new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    );

    let elapsedDays = 0;
    if (start && end) {
      if (todayIso > end) {
        elapsedDays = totalDays;
      } else if (todayIso >= start) {
        elapsedDays = Math.min(totalDays, diffDaysInclusive(start, todayIso));
      }
    }

    const remainingDays = Math.max(0, totalDays - elapsedDays);
    const progressPct = totalDays > 0 ? Math.round((elapsedDays / totalDays) * 100) : 0;
    const gaps = this.journeyItems().filter(
      (i): i is Extract<MandatJourneyItem, { kind: 'gap' }> => i.kind === 'gap'
    );
    const gapDaysTotal = gaps.reduce((sum, g) => sum + g.durationDays, 0);

    return {
      totalDays,
      elapsedDays,
      remainingDays,
      progressPct,
      gapCount: gaps.length,
      gapDaysTotal,
    };
  });

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly mandateHttpService = inject(MandateHttpService);
  private readonly phaseHttpService = inject(PhaseHttpService);
  private readonly appStateService = inject(AppStateService);
  private readonly toast = inject(ToastService);

  ngOnInit(): void {
    this.mandatId.set(this.route.snapshot.paramMap.get('id'));
    this.loadMandat();
  }

  loadMandat(): void {
    const id = this.mandatId();
    if (!id) {
      this.hasError.set(true);
      this.isLoading.set(false);
      this.toast.error('ID de période de mandat non fourni.');
      return;
    }

    this.isLoading.set(true);
    this.hasError.set(false);
    this.mandateHttpService
      .getMandateById(id)
      .pipe(
        map(response => response.data),
        finalize(() => this.isLoading.set(false)),
        catchError(err => {
          console.error('Error fetching periode mandat details:', err);
          this.toast.error('Erreur lors de la récupération du détail du mandat.');
          this.hasError.set(true);
          return of(null);
        })
      )
      .subscribe(mandat => {
        this.periodeMandat.set(mandat);
      });
  }

  getMandatStatusBadge(mandat: PeriodeMandatDto): { label: string; variant: UiBadgeVariant } {
    const status = mandat.status || (mandat.estActif ? 'ACTIVE' : 'CLOSED_ARCHIVED');
    switch (status) {
      case 'ACTIVE':
        return { label: 'Mandat Actif', variant: 'success' };
      case 'DRAFT':
        return { label: 'Brouillon', variant: 'warning' };
      case 'UPCOMING':
        return { label: 'À venir', variant: 'info' };
      case 'CLOSED_ARCHIVED':
      default:
        return { label: 'Archivé', variant: 'neutral' };
    }
  }

  getPhaseStatusBadge(phase: PhaseModel): { label: string; variant: UiBadgeVariant } {
    const s = phase.status ? phase.status.toUpperCase() : 'FUTURE';
    switch (s) {
      case 'CURRENT':
      case 'ACTIVE':
        return { label: 'En cours', variant: 'success' };
      case 'EXTENDED':
        return { label: 'Prolongée', variant: 'brand' };
      case 'CLOSED':
      case 'PASSED':
        return { label: 'Terminée', variant: 'neutral' };
      case 'FUTURE':
      case 'PLANNED':
      default:
        return { label: 'À venir', variant: 'info' };
    }
  }

  goToEdit(periodeMandatId: string): void {
    this.router.navigate(['/mandats', 'edit', periodeMandatId]);
  }

  onTimelinePhaseSelect(index: number): void {
    this.selectedPhaseIndex.set(index);
    const el = document.getElementById(`journey-phase-${index}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  onJourneyPhaseFocus(index: number): void {
    this.selectedPhaseIndex.set(index);
  }

  planGapSlot(periodeMandatId: string, startDate: string, endDate: string): void {
    this.router.navigate(['/mandats', 'edit', periodeMandatId], {
      queryParams: { gapStart: startDate, gapEnd: endDate },
    });
  }

  activateMandat(mandat: MandateModel): void {
    if (mandat.status === 'ACTIVE' || mandat.estActif) return;
    this.isActivating.set(true);
    this.mandateHttpService.activateMandate(mandat.id).subscribe({
      next: res => {
        this.isActivating.set(false);
        this.toast.success(`Le mandat "${mandat.nom}" a été activé avec succès.`);
        if (res.data) {
          this.appStateService.setSelectedMandat(res.data);
        }
        this.loadMandat();
      },
      error: err => {
        this.isActivating.set(false);
        this.toast.error("Impossible d'activer ce mandat.");
        console.error('Failed to activate mandat', err);
      },
    });
  }

  updateMandatStatus(status: MandateStatus): void {
    const current = this.periodeMandat();
    if (!current) return;
    this.isUpdatingStatus.set(true);
    this.mandateHttpService.updateMandateStatus(current.id, status).subscribe({
      next: () => {
        this.isUpdatingStatus.set(false);
        this.toast.success('Le statut du mandat a été mis à jour.');
        this.appStateService.refreshMandats().subscribe();
        this.loadMandat();
      },
      error: err => {
        this.isUpdatingStatus.set(false);
        this.toast.error('Erreur lors du changement de statut.');
        console.error('Failed to update status', err);
      },
    });
  }

  openDeleteModal(): void {
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.isDeleteModalOpen.set(false);
  }

  confirmDelete(): void {
    const id = this.mandatId();
    if (!id) return;
    this.isDeleting.set(true);
    this.mandateHttpService.deleteMandate(id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.appStateService.refreshMandats().subscribe();
        this.toast.success('Le mandat a été supprimé avec succès.');
        this.closeDeleteModal();
        this.router.navigate(['/mandats', 'list']);
      },
      error: err => {
        this.isDeleting.set(false);
        this.toast.error('Erreur lors de la suppression du mandat.');
        console.error('Failed to delete mandat', err);
        this.closeDeleteModal();
      },
    });
  }

  openCampaignModal(phase: PhaseModel): void {
    this.selectedPhaseForCampaign.set(phase);
    this.campaignStartDate.set(
      this.dateArrayToString(phase.dateDebutInscription) || this.dateArrayToString(phase.dateDebut)
    );
    this.campaignEndDate.set(
      this.dateArrayToString(phase.dateFinInscription) || this.dateArrayToString(phase.dateFin)
    );
    this.isCampaignModalOpen.set(true);
  }

  closeCampaignModal(): void {
    this.isCampaignModalOpen.set(false);
    this.selectedPhaseForCampaign.set(null);
  }

  submitOpenCampaign(): void {
    const phase = this.selectedPhaseForCampaign();
    const start = this.campaignStartDate();
    const end = this.campaignEndDate();
    if (!phase || !start || !end) {
      this.toast.error('Veuillez renseigner les dates de début et de fin de campagne.');
      return;
    }

    this.isSubmittingCampaign.set(true);
    this.phaseHttpService.openRegistrationCampaign(phase.id, start, end).subscribe({
      next: () => {
        this.isSubmittingCampaign.set(false);
        this.toast.success(`Campagne d'adhésion pour "${phase.nom}" ouverte avec succès !`);
        this.closeCampaignModal();
        this.loadMandat();
      },
      error: err => {
        this.isSubmittingCampaign.set(false);
        this.toast.error("Échec de l'ouverture de la campagne d'adhésion.");
        console.error('Failed to open campaign', err);
      },
    });
  }

  openProlongModal(phase: PhaseModel): void {
    this.selectedPhaseForProlong.set(phase);
    this.prolongEndDate.set(
      this.dateArrayToString(phase.dateFinInscription) || this.dateArrayToString(phase.dateFin)
    );
    this.prolongMotif.set(phase.motifProlongation || '');
    this.isProlongModalOpen.set(true);
  }

  closeProlongModal(): void {
    this.isProlongModalOpen.set(false);
    this.selectedPhaseForProlong.set(null);
    this.prolongMotif.set('');
  }

  submitProlongCampaign(): void {
    const phase = this.selectedPhaseForProlong();
    const end = this.prolongEndDate();
    const motif = this.prolongMotif().trim();
    if (!phase || !end || !motif) {
      this.toast.error('Veuillez préciser la nouvelle date de fin et le motif officiel.');
      return;
    }

    this.isSubmittingProlong.set(true);
    this.phaseHttpService.prolongRegistrationCampaign(phase.id, end, motif).subscribe({
      next: () => {
        this.isSubmittingProlong.set(false);
        this.toast.success("Campagne d'adhésion prolongée avec succès !");
        this.closeProlongModal();
        this.loadMandat();
      },
      error: err => {
        this.isSubmittingProlong.set(false);
        this.toast.error('Échec de la prolongation de la campagne.');
        console.error('Failed to prolong campaign', err);
      },
    });
  }

  closeCampaign(phase: PhaseModel): void {
    this.phaseHttpService.closeRegistrationCampaign(phase.id).subscribe({
      next: () => {
        this.toast.success(`La campagne d'inscription de la phase "${phase.nom}" a été clôturée.`);
        this.loadMandat();
      },
      error: err => {
        this.toast.error('Impossible de clôturer la campagne.');
        console.error('Failed to close campaign', err);
      },
    });
  }

  openClosePhaseModal(phase: PhaseModel): void {
    const mandat = this.periodeMandat();
    this.selectedPhaseToClose.set(phase);
    this.closePhaseAutoNext.set(true);

    const nextIndex = (mandat?.phases?.length ?? 1) + 1;
    this.nextPhaseName.set(`Phase ${nextIndex}`);

    const d = new Date(this.dateArrayToString(phase.dateFin));
    d.setUTCDate(d.getUTCDate() + 1);
    const defaultStart = d.toISOString().slice(0, 10);
    const mandatEnd = mandat ? this.dateArrayToString(mandat.dateFin) : defaultStart;

    this.nextPhaseStartDate.set(defaultStart <= mandatEnd ? defaultStart : '');
    this.nextPhaseEndDate.set(defaultStart <= mandatEnd ? mandatEnd : '');
    this.nextPhaseRegStartDate.set('');
    this.nextPhaseRegEndDate.set('');
    this.isClosePhaseModalOpen.set(true);
  }

  closeClosePhaseModal(): void {
    this.isClosePhaseModalOpen.set(false);
    this.selectedPhaseToClose.set(null);
  }

  submitClosePhase(): void {
    const phase = this.selectedPhaseToClose();
    if (!phase) return;

    const existingNext = this.existingNextPhaseForClose();
    const canTransition = !existingNext && this.hasRemainingMandateTime();
    const useAuto = this.closePhaseAutoNext();

    const payload: ClosePhaseRequest = {
      autoCreateNextPhase: canTransition ? useAuto : false,
    };

    if (canTransition && !useAuto) {
      if (!this.nextPhaseStartDate() || !this.nextPhaseEndDate()) {
        this.toast.error('Veuillez renseigner les dates de la phase suivante.');
        return;
      }
      payload.nextPhaseName = this.nextPhaseName().trim() || undefined;
      payload.nextPhaseDateDebut = this.nextPhaseStartDate();
      payload.nextPhaseDateFin = this.nextPhaseEndDate();
      if (this.nextPhaseRegStartDate()) payload.nextPhaseDateDebutInscription = this.nextPhaseRegStartDate();
      if (this.nextPhaseRegEndDate()) payload.nextPhaseDateFinInscription = this.nextPhaseRegEndDate();
    } else if (canTransition && useAuto && this.nextPhaseName().trim()) {
      payload.nextPhaseName = this.nextPhaseName().trim();
    }

    this.isClosingPhase.set(true);
    this.phaseHttpService.closePhase(phase.id, payload).subscribe({
      next: res => {
        this.isClosingPhase.set(false);
        const result = res.data;
        if (result?.nextPhase) {
          const modeLabel = result.nextPhaseCreatedAutomatically ? 'automatiquement' : 'manuellement';
          this.toast.success(
            `Phase "${phase.nom}" clôturée. "${result.nextPhase.nom}" prête (${modeLabel}).`
          );
        } else {
          this.toast.success(`Phase "${phase.nom}" clôturée.`);
        }
        this.closeClosePhaseModal();
        this.appStateService.refreshMandats().subscribe();
        this.loadMandat();
      },
      error: err => {
        this.isClosingPhase.set(false);
        this.toast.error(err?.error?.message || 'Impossible de clôturer cette phase.');
        console.error('Failed to close phase', err);
      },
    });
  }

  isCampaignOpen(phase: PhaseModel): boolean {
    if (!phase.dateDebutInscription || !phase.dateFinInscription) return false;
    const now = new Date();
    const start = new Date(this.dateArrayToString(phase.dateDebutInscription));
    const end = new Date(this.dateArrayToString(phase.dateFinInscription));
    end.setHours(23, 59, 59);
    return now >= start && now <= end;
  }

  dateArrayToString(dateArray: [number, number, number] | number[] | null | undefined): string {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3) return '';
    const [year, month, day] = dateArray;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}
