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
  LucideInfo,
  LucideLayers,
  LucideLock,
  LucideMegaphone,
  LucidePencil,
  LucideTrash,
  LucideZap,
} from '@lucide/angular';
import { catchError, finalize, map, of } from 'rxjs';
import { ArrayDatePipe } from '../../../../core/pipes/array-data.pipe';
import { AppStateService } from '../../../../core/services/app-state.service';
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
import { PhaseHttpService } from '../../services/phase-http.service';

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
    LucideLayers,
    LucideZap,
    LucideArchive,
    LucidePencil,
    LucideTrash,
    LucideMegaphone,
    LucideLock,
    LucideInfo,
    LucideCheck,
  ],
  templateUrl: './periode-mandat-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./periode-mandat-detail.component.scss'],
})
export class PeriodeMandatDetailComponent implements OnInit {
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

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Mandats', link: '/mandats/list' },
    { label: this.periodeMandat()?.nom ?? 'Détails' },
  ]);

  readonly timelinePhases = computed<TimelinePhase[]>(() => {
    const mandat = this.periodeMandat();
    if (!mandat?.phases) return [];
    return mandat.phases.map(p => ({
      nom: p.nom,
      dateDebut: this.dateArrayToString(p.dateDebut),
      dateFin: this.dateArrayToString(p.dateFin),
      isValid: true,
    }));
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
