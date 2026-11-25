import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  LucideCheck,
  LucideInfo,
  LucideLayers,
  LucidePlus,
  LucideSlidersHorizontal,
  LucideSparkles,
} from '@lucide/angular';
import { catchError, finalize, of, Subscription } from 'rxjs';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiChoiceCardComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
} from '../../../../shared/ui';
import { PhaseFormItemComponent } from '../../components/phase-form-item/phase-form-item.component';
import { PhaseTimelineComponent, TimelinePhase } from '../../components/phase-timeline/phase-timeline.component';
import { CreatePeriodeMandatModel, MandatStatus } from '../../models/mandate.model';
import { CreatePhaseModel, UpdatePhaseModel } from '../../models/phase.model';
import { PeriodeMandatHttpService } from '../../services/mandate-http.service';

export interface PhaseFormGroup {
  id: FormControl<string | null>;
  nom: FormControl<string | null>;
  dateDebut: FormControl<string | null>;
  dateFin: FormControl<string | null>;
  dateDebutInscription: FormControl<string | null>;
  dateFinInscription: FormControl<string | null>;
}

export interface PeriodeMandatForm {
  nom: FormControl<string | null>;
  dateDebut: FormControl<string | null>;
  dateFin: FormControl<string | null>;
  estActif: FormControl<boolean | null>;
  status: FormControl<MandatStatus | null>;
  calculatePhasesAutomatically: FormControl<boolean | null>;
  numberOfPhases: FormControl<number | null>;
  phases: FormArray<FormGroup<PhaseFormGroup>>;
}

const phasesValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const formGroup = control as FormGroup<PeriodeMandatForm>;
  const dateDebutMandat = formGroup.controls.dateDebut.value;
  const dateFinMandat = formGroup.controls.dateFin.value;
  const phases = formGroup.controls.phases;

  if (!dateDebutMandat || !dateFinMandat) {
    return null;
  }

  const normalizeDate = (d: Date): Date => {
    d.setUTCHours(0, 0, 0, 0);
    return d;
  };

  const mandateStart = normalizeDate(new Date(dateDebutMandat));
  const mandateEnd = normalizeDate(new Date(dateFinMandat));

  if (mandateStart.getTime() > mandateEnd.getTime()) {
    return {
      mandateDateOrder: true,
      message: 'La date de début du mandat doit être antérieure à sa date de fin.',
    };
  }

  if (phases.length === 0) {
    return null;
  }

  const items = phases.controls.map(p => p.value).filter(v => v.dateDebut && v.dateFin);
  if (items.length === 0) {
    return null;
  }

  const sorted = [...items].sort((a, b) => new Date(a.dateDebut!).getTime() - new Date(b.dateDebut!).getTime());

  for (let i = 0; i < sorted.length; i++) {
    const start = normalizeDate(new Date(sorted[i].dateDebut!));
    const end = normalizeDate(new Date(sorted[i].dateFin!));

    if (start.getTime() > end.getTime()) {
      return {
        phaseDateOrder: true,
        message: `La phase "${sorted[i].nom}" a une date de début après sa date de fin.`,
      };
    }

    if (start.getTime() < mandateStart.getTime()) {
      return {
        phaseOutsideMandate: true,
        message: `La phase "${sorted[i].nom}" commence avant le début du mandat.`,
      };
    }

    if (end.getTime() > mandateEnd.getTime()) {
      return {
        phaseOutsideMandate: true,
        message: `La phase "${sorted[i].nom}" se termine après la fin du mandat.`,
      };
    }

    if (i < sorted.length - 1) {
      const nextStart = normalizeDate(new Date(sorted[i + 1].dateDebut!));
      if (end.getTime() >= nextStart.getTime()) {
        return {
          phaseOverlap: true,
          message: `La phase "${sorted[i].nom}" et la phase suivante se chevauchent.`,
        };
      }
    }
  }

  return null;
};

@Component({
  selector: 'app-periode-mandat-add-edit',
  templateUrl: './periode-mandat-add-edit.component.html',
  styleUrl: './periode-mandat-add-edit.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PhaseTimelineComponent,
    PhaseFormItemComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiCalloutComponent,
    UiChoiceCardComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    LucideInfo,
    LucideLayers,
    LucideSparkles,
    LucideSlidersHorizontal,
    LucidePlus,
    LucideCheck,
  ],
})
export class PeriodeMandatAddEditComponent implements OnInit, OnDestroy {
  periodeMandatForm!: FormGroup<PeriodeMandatForm>;
  readonly periodeMandatId = signal<string | null>(null);
  readonly isLoading = signal(false);

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Mandats', link: '/mandats/list' },
    { label: this.periodeMandatId() ? 'Modifier le mandat' : 'Nouveau mandat' },
  ]);

  private deletedPhaseIds: string[] = [];
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly periodeMandatHttpService = inject(PeriodeMandatHttpService);
  private readonly toast = inject(ToastService);

  private routeSubscription?: Subscription;

  get phasesFormArray(): FormArray<FormGroup<PhaseFormGroup>> {
    return this.periodeMandatForm.controls.phases;
  }

  get timelinePhases(): TimelinePhase[] {
    return this.phasesFormArray.controls.map((c, i) => {
      const value = c.value;
      return {
        nom: value.nom ?? `Phase ${i + 1}`,
        dateDebut: value.dateDebut ?? '',
        dateFin: value.dateFin ?? '',
        isValid: c.valid,
        isOverlapping: false,
        isOutsideMandate: false,
        isDateOrderInvalid: false,
      };
    });
  }

  get formErrorMessage(): string | null {
    const errors = this.periodeMandatForm.errors;
    return (errors?.['message'] as string | undefined) ?? null;
  }

  ngOnInit(): void {
    this.periodeMandatForm = this.fb.group<PeriodeMandatForm>(
      {
        nom: this.fb.control<string | null>(null, Validators.required),
        dateDebut: this.fb.control<string | null>(null, Validators.required),
        dateFin: this.fb.control<string | null>(null, Validators.required),
        estActif: this.fb.control<boolean | null>(false),
        status: this.fb.control<MandatStatus | null>('DRAFT'),
        calculatePhasesAutomatically: this.fb.control<boolean | null>(true),
        numberOfPhases: this.fb.control<number | null>(2),
        phases: this.fb.array<FormGroup<PhaseFormGroup>>([]),
      },
      { validators: phasesValidator }
    );

    this.routeSubscription = this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      this.periodeMandatId.set(id);
      if (id) {
        this.loadPeriodeMandatForEdit(id);
      }
    });
  }

  addPhase(): void {
    const phase = this.fb.group<PhaseFormGroup>({
      id: this.fb.control<string | null>(null),
      nom: this.fb.control<string | null>(null, Validators.required),
      dateDebut: this.fb.control<string | null>(null, Validators.required),
      dateFin: this.fb.control<string | null>(null, Validators.required),
      dateDebutInscription: this.fb.control<string | null>(null),
      dateFinInscription: this.fb.control<string | null>(null),
    });
    this.phasesFormArray.push(phase);
  }

  removePhase(index: number): void {
    const phaseControl = this.phasesFormArray.at(index);
    const phaseId = phaseControl.get('id')?.value;

    if (phaseId) {
      this.deletedPhaseIds.push(phaseId);
    }

    this.phasesFormArray.removeAt(index);
  }

  onSubmit(): void {
    if (this.periodeMandatForm.invalid) {
      this.periodeMandatForm.markAllAsTouched();
      this.toast.error('Veuillez corriger les erreurs dans le formulaire.');
      return;
    }

    this.isLoading.set(true);
    const formValue = this.periodeMandatForm.getRawValue();

    const createPhases: CreatePhaseModel[] = [];
    const updatePhases: UpdatePhaseModel[] = [];

    if (!formValue.calculatePhasesAutomatically) {
      formValue.phases.forEach(phase => {
        if (phase.id) {
          updatePhases.push({
            id: phase.id,
            nom: phase.nom!,
            dateDebut: phase.dateDebut!,
            dateFin: phase.dateFin!,
            dateDebutInscription: phase.dateDebutInscription || undefined,
            dateFinInscription: phase.dateFinInscription || undefined,
          });
        } else {
          createPhases.push({
            nom: phase.nom!,
            dateDebut: phase.dateDebut!,
            dateFin: phase.dateFin!,
            dateDebutInscription: phase.dateDebutInscription || undefined,
            dateFinInscription: phase.dateFinInscription || undefined,
          });
        }
      });
    }

    const statusValue = formValue.status || (formValue.estActif ? 'ACTIVE' : 'DRAFT');

    const periodeMandatPayload: CreatePeriodeMandatModel = {
      nom: formValue.nom!,
      dateDebut: formValue.dateDebut!,
      dateFin: formValue.dateFin!,
      estActif: formValue.estActif || statusValue === 'ACTIVE',
      status: statusValue,
      calculatePhasesAutomatically: formValue.calculatePhasesAutomatically!,
      numberOfPhases: formValue.calculatePhasesAutomatically ? formValue.numberOfPhases : undefined,
      createPhases: createPhases.length > 0 ? createPhases : undefined,
      updatePhases: updatePhases.length > 0 ? updatePhases : undefined,
      deletePhaseIds: this.deletedPhaseIds.length > 0 ? this.deletedPhaseIds : undefined,
    };

    const currentId = this.periodeMandatId();
    const action$ = currentId
      ? this.periodeMandatHttpService.updatePeriodeMandat(currentId, periodeMandatPayload)
      : this.periodeMandatHttpService.createPeriodeMandat(periodeMandatPayload);

    action$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => {
        const action = currentId ? 'mise à jour' : 'créée';
        this.toast.success(`La période de mandat a été ${action} avec succès.`);
        this.router.navigate(['/mandats', 'list']);
      },
      error: (err: unknown) => {
        console.error(err);
        this.toast.error('Une erreur est survenue lors de la sauvegarde de la période de mandat.');
      },
    });
  }

  private loadPeriodeMandatForEdit(id: string): void {
    this.isLoading.set(true);
    this.periodeMandatHttpService
      .getPeriodeMandatById(id)
      .pipe(
        finalize(() => this.isLoading.set(false)),
        catchError((err: unknown) => {
          console.error('Error fetching periode mandat for edit:', err);
          this.toast.error('Erreur lors du chargement de la période de mandat.');
          this.router.navigate(['/mandats', 'list']);
          return of(null);
        })
      )
      .subscribe(response => {
        if (response?.data) {
          const periodeMandat = response.data;
          this.periodeMandatForm.patchValue({
            nom: periodeMandat.nom,
            dateDebut: this.dateArrayToString(periodeMandat.dateDebut),
            dateFin: this.dateArrayToString(periodeMandat.dateFin),
            estActif: periodeMandat.estActif ?? false,
            status: (periodeMandat.status as MandatStatus) || (periodeMandat.estActif ? 'ACTIVE' : 'CLOSED_ARCHIVED'),
            calculatePhasesAutomatically: false,
            numberOfPhases: null,
          });

          this.phasesFormArray.clear();
          this.deletedPhaseIds = [];

          periodeMandat.phases.forEach(phase => {
            this.phasesFormArray.push(
              this.fb.group<PhaseFormGroup>({
                id: this.fb.control<string | null>(phase.id),
                nom: this.fb.control<string | null>(phase.nom, Validators.required),
                dateDebut: this.fb.control<string | null>(this.dateArrayToString(phase.dateDebut), Validators.required),
                dateFin: this.fb.control<string | null>(this.dateArrayToString(phase.dateFin), Validators.required),
                dateDebutInscription: phase.dateDebutInscription
                  ? this.fb.control<string | null>(this.dateArrayToString(phase.dateDebutInscription))
                  : this.fb.control<string | null>(null),
                dateFinInscription: phase.dateFinInscription
                  ? this.fb.control<string | null>(this.dateArrayToString(phase.dateFinInscription))
                  : this.fb.control<string | null>(null),
              })
            );
          });
        }
      });
  }

  private dateArrayToString(dateArray: [number, number, number] | null | undefined): string {
    if (!dateArray) return '';
    const [year, month, day] = dateArray;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }

  goBack(): void {
    this.router.navigate(['/mandats', 'list']);
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }
}
