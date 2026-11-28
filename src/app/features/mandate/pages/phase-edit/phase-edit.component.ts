import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  LucideCalendarRange,
  LucideCheck,
  LucideMegaphone,
  LucideTag,
} from '@lucide/angular';
import { finalize, of, Subscription, switchMap } from 'rxjs';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../../../shared/ui';
import { PhaseModel, UpdatePhaseModel } from '../../models/phase.model';
import { PhaseHttpService } from '../../services/phase-http.service';

@Component({
  selector: 'app-phase-edit',
  imports: [
    ReactiveFormsModule,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiCalloutComponent,
    UiBadgeComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    UiSkeletonComponent,
    LucideTag,
    LucideCalendarRange,
    LucideMegaphone,
    LucideCheck,
  ],
  templateUrl: './phase-edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-edit.component.scss'],
})
export class PhaseEditComponent implements OnInit, OnDestroy {
  phaseForm!: FormGroup;
  readonly phaseId = signal<string | null>(null);
  readonly periodeMandatId = signal<string | null>(null);
  readonly phaseData = signal<PhaseModel | null>(null);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => {
    const pmId = this.periodeMandatId();
    const list: UiBreadcrumbItem[] = [
      { label: 'Tableau de bord', link: '/members/dashboard' },
      { label: 'Mandats', link: '/mandats/list' },
    ];
    if (pmId) {
      list.push({ label: 'Détails du mandat', link: `/mandats/${pmId}` });
    }
    list.push({ label: this.phaseData()?.nom ?? 'Modifier la phase' });
    return list;
  });

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly phaseHttpService = inject(PhaseHttpService);
  private readonly toast = inject(ToastService);
  private routeSub?: Subscription;

  get backRoute(): string {
    const pmId = this.periodeMandatId();
    return pmId ? `/mandats/${pmId}` : '/mandats/list';
  }

  ngOnInit(): void {
    this.phaseForm = this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(2)]],
      dateDebut: ['', Validators.required],
      dateFin: ['', Validators.required],
      dateDebutInscription: [''],
      dateFinInscription: [''],
    });

    this.routeSub = this.route.paramMap
      .pipe(
        switchMap(params => {
          const id = params.get('id');
          this.phaseId.set(id);
          if (!id) {
            this.toast.error('ID de phase non trouvé.');
            this.router.navigate(['/mandats', 'list']);
            return of(null);
          }
          this.periodeMandatId.set(this.route.snapshot.queryParamMap.get('periodeMandatId'));
          return this.phaseHttpService.getPhaseById(id);
        })
      )
      .subscribe({
        next: response => {
          if (response?.data) {
            const phase = response.data;
            this.phaseData.set(phase);
            this.phaseForm.patchValue({
              nom: phase.nom,
              dateDebut: this.dateArrayToString(phase.dateDebut),
              dateFin: this.dateArrayToString(phase.dateFin),
              dateDebutInscription: this.dateArrayToString(phase.dateDebutInscription),
              dateFinInscription: this.dateArrayToString(phase.dateFinInscription),
            });
          }
          this.isLoading.set(false);
        },
        error: err => {
          console.error('Error loading phase:', err);
          this.toast.error('Impossible de charger les données de la phase.');
          this.isLoading.set(false);
        },
      });
  }

  getPhaseStatusBadge(status: string | undefined): { label: string; variant: UiBadgeVariant } {
    switch (status) {
      case 'CURRENT':
        return { label: 'En cours', variant: 'success' };
      case 'EXTENDED':
        return { label: 'Prolongée', variant: 'brand' };
      case 'FUTURE':
        return { label: 'À venir', variant: 'info' };
      case 'PASSED':
      case 'CLOSED':
        return { label: 'Terminée', variant: 'neutral' };
      default:
        return { label: status || 'Inconnu', variant: 'neutral' };
    }
  }

  onSubmit(): void {
    const id = this.phaseId();
    if (this.phaseForm.invalid || !id) {
      this.phaseForm.markAllAsTouched();
      this.toast.error('Veuillez corriger les erreurs dans le formulaire.');
      return;
    }

    this.isSaving.set(true);
    const formValue = this.phaseForm.value;

    const payload: UpdatePhaseModel = {
      id,
      nom: formValue.nom.trim(),
      dateDebut: formValue.dateDebut,
      dateFin: formValue.dateFin,
      dateDebutInscription: formValue.dateDebutInscription || undefined,
      dateFinInscription: formValue.dateFinInscription || undefined,
    };

    this.phaseHttpService
      .updatePhase(id, payload)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: updatedPhase => {
          this.toast.success('La phase a été mise à jour avec succès.');
          this.phaseData.set(updatedPhase);
          this.navigateBack();
        },
        error: err => {
          console.error('Error updating phase:', err);
          this.toast.error('Une erreur est survenue lors de la mise à jour de la phase.');
        },
      });
  }

  navigateBack(): void {
    const pmId = this.periodeMandatId();
    if (pmId) {
      this.router.navigate(['/mandats', pmId]);
    } else {
      this.router.navigate(['/mandats', 'list']);
    }
  }

  dateArrayToString(dateArray: [number, number, number] | null | undefined): string {
    if (!dateArray) return '';
    const [year, month, day] = dateArray;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }
}
