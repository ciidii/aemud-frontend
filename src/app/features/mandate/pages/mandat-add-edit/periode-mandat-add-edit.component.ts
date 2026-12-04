import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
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
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideCheck,
  LucideClock,
  LucideInfo,
  LucideLayers,
  LucidePlus,
  LucideRotateCcw,
  LucideTrash,
} from '@lucide/angular';
import {catchError, finalize, of, startWith} from 'rxjs';
import {AppStateService} from '../../../../core/services/app-state.service';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  duplicateValueValidator,
  focusFirstInvalidControl,
  getControlError,
  hasControlError,
} from '../../../../core/utils/form-error.utils';
import {
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
} from '../../../../shared/ui';
import {PhaseFormItemComponent} from '../../components/phase-form-item/phase-form-item.component';
import {CreatePeriodeMandatModel, MandatStatus} from '../../models/mandate.model';
import {CreatePhaseModel, UpdatePhaseModel} from '../../models/phase.model';
import {PeriodeMandatHttpService} from '../../services/mandate-http.service';
import {
  addDaysIso,
  addMonthsEndIso,
  diffDaysInclusive,
  findGapSlots,
  generateEqualPhasesDraft,
  parseIsoDateUtc,
} from '../../utils/mandate-date.utils';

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

  const mandateStart = parseIsoDateUtc(dateDebutMandat);
  const mandateEnd = parseIsoDateUtc(dateFinMandat);
  if (!mandateStart || !mandateEnd) {
    return null;
  }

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

  const sorted = [...items].sort((a, b) => a.dateDebut!.localeCompare(b.dateDebut!));

  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i].dateDebut!;
    const end = sorted[i].dateFin!;

    if (start > end) {
      return {
        phaseDateOrder: true,
        message: `La phase "${sorted[i].nom}" a une date de début après sa date de fin.`,
      };
    }

    if (start < dateDebutMandat) {
      return {
        phaseOutsideMandate: true,
        message: `La phase "${sorted[i].nom}" commence avant le début du mandat.`,
      };
    }

    if (end > dateFinMandat) {
      return {
        phaseOutsideMandate: true,
        message: `La phase "${sorted[i].nom}" se termine après la fin du mandat.`,
      };
    }

    if (i < sorted.length - 1) {
      const nextStart = sorted[i + 1].dateDebut!;
      if (end >= nextStart) {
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
    DatePipe,
    ReactiveFormsModule,
    PhaseFormItemComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiCalloutComponent,
    UiBadgeComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    LucideInfo,
    LucideLayers,
    LucideClock,
    LucideRotateCcw,
    LucidePlus,
    LucideCheck,
    LucideTrash,
  ],
})
export class PeriodeMandatAddEditComponent implements OnInit {
  periodeMandatForm!: FormGroup<PeriodeMandatForm>;
  readonly periodeMandatId = signal<string | null>(null);
  readonly isLoading = signal(false);
  readonly selectedPhaseIndex = signal<number | null>(null);
  readonly serverErrorMessage = signal<string | null>(null);
  readonly phaseEditorSection = viewChild<ElementRef<HTMLElement>>('phaseEditorSection');

  selectPhaseAndScroll(index: number): void {
    this.selectedPhaseIndex.set(index);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      queueMicrotask(() => {
        this.phaseEditorSection()?.nativeElement.scrollIntoView?.({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  }

  private readonly formTick = signal(0);
  private deletedPhaseIds: string[] = [];

  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly periodeMandatHttpService = inject(PeriodeMandatHttpService);
  private readonly appStateService = inject(AppStateService);
  private readonly toast = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);

  private readonly allMandates = toSignal(this.appStateService.mandats$, { initialValue: [] });
  readonly currentYear = new Date().getUTCFullYear();

  readonly previousMandatRef = computed(() => {
    const currentId = this.periodeMandatId();
    const candidates = this.allMandates()
      .filter(m => m.id !== currentId && Boolean(m.dateFin))
      .map(m => ({
        nom: m.nom,
        endIso: this.dateArrayToString(m.dateFin),
      }))
      .filter(m => Boolean(m.endIso))
      .sort((a, b) => b.endIso.localeCompare(a.endIso));

    if (candidates.length === 0) return null;
    const latest = candidates[0];
    return {
      nom: latest.nom,
      endIso: latest.endIso,
      nextDayIso: addDaysIso(latest.endIso, 1),
    };
  });

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Gouvernance' },
    { label: 'Mandats', link: '/mandats/list' },
    { label: this.periodeMandatId() ? 'Modifier le mandat' : 'Nouveau mandat' },
  ]);

  readonly mandateBounds = computed(() => {
    this.formTick();
    const start = this.periodeMandatForm?.controls.dateDebut.value ?? '';
    const end = this.periodeMandatForm?.controls.dateFin.value ?? '';
    const valid = Boolean(start && end && start <= end);
    const totalDays = valid ? diffDaysInclusive(start, end) : 0;
    const approxMonths = totalDays > 0 ? Math.max(1, Math.round(totalDays / 30.4)) : 0;
    return { start, end, valid, totalDays, approxMonths };
  });

  readonly freeSlots = computed(() => {
    this.formTick();
    const bounds = this.mandateBounds();
    if (!bounds.valid) return [];
    const phases = this.phasesFormArray.controls.map(c => ({
      dateDebut: c.value.dateDebut ?? '',
      dateFin: c.value.dateFin ?? '',
    }));
    return findGapSlots(bounds.start, bounds.end, phases);
  });

  readonly formErrorMessage = computed<string | null>(() => {
    this.formTick();
    const errors = this.periodeMandatForm?.errors;
    return (errors?.['message'] as string | undefined) ?? null;
  });

  readonly effectiveSelectedPhaseIndex = computed<number | null>(() => {
    this.formTick();
    const len = this.phasesFormArray?.length ?? 0;
    if (len === 0) return null;
    const explicit = this.selectedPhaseIndex();
    if (explicit !== null && explicit >= 0 && explicit < len) return explicit;
    return 0;
  });

  readonly phaseSummaries = computed(() => {
    this.formTick();
    const controls = this.phasesFormArray?.controls ?? [];
    const bounds = this.mandateBounds();

    return controls.map((ctrl, idx) => {
      const start = ctrl.value.dateDebut ?? '';
      const end = ctrl.value.dateFin ?? '';
      const durationDays = start && end && start <= end ? diffDaysInclusive(start, end) : 0;

      const isDateOrderInvalid = Boolean(start && end && start > end);
      const isOutsideMandate = Boolean(
        bounds.valid && ((start && start < bounds.start) || (end && end > bounds.end))
      );
      const isOverlapping = Boolean(
        start &&
          end &&
          controls.some((other, oIdx) => {
            if (oIdx === idx) return false;
            const oStart = other.value.dateDebut ?? '';
            const oEnd = other.value.dateFin ?? '';
            if (!oStart || !oEnd) return false;
            return start <= oEnd && oStart <= end;
          })
      );

      const hasIssue =
        (ctrl.invalid && (ctrl.touched || ctrl.dirty)) ||
        isDateOrderInvalid ||
        isOutsideMandate ||
        isOverlapping;

      return {
        index: idx,
        control: ctrl,
        title: ctrl.value.nom?.trim() || `Phase ${idx + 1}`,
        dateDebut: start,
        dateFin: end,
        durationDays,
        hasIssue,
      };
    });
  });

  readonly selectedPhaseControl = computed(() => {
    const idx = this.effectiveSelectedPhaseIndex();
    if (idx === null) return null;
    const summary = this.phaseSummaries()[idx];
    return summary ? { index: idx, control: summary.control } : null;
  });

  get phasesFormArray(): FormArray<FormGroup<PhaseFormGroup>> {
    return this.periodeMandatForm.controls.phases;
  }

  ngOnInit(): void {
    this.periodeMandatForm = this.fb.group<PeriodeMandatForm>(
      {
        nom: this.fb.control<string | null>(null, [
          Validators.required,
          duplicateValueValidator(
            () => this.allMandates().filter(m => m.id !== this.periodeMandatId()).map(m => m.nom),
            'Une période de mandat avec ce nom existe déjà.'
          ),
        ]),
        dateDebut: this.fb.control<string | null>(null, Validators.required),
        dateFin: this.fb.control<string | null>(null, Validators.required),
        estActif: this.fb.control<boolean | null>(false),
        status: this.fb.control<MandatStatus | null>('DRAFT'),
        calculatePhasesAutomatically: this.fb.control<boolean | null>(false),
        numberOfPhases: this.fb.control<number | null>(null),
        phases: this.fb.array<FormGroup<PhaseFormGroup>>([]),
      },
      { validators: phasesValidator }
    );

    this.periodeMandatForm.valueChanges
      .pipe(startWith(this.periodeMandatForm.getRawValue()), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.serverErrorMessage.set(null);
        this.formTick.update(v => v + 1);
      });

    this.periodeMandatForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      this.periodeMandatId.set(id);
      if (id) {
        this.loadPeriodeMandatForEdit(id);
      }
    });

    this.appStateService.loadInitialMandat().subscribe();
  }

  applyAcademicYearPreset(startYear: number): void {
    const start = `${startYear}-10-01`;
    const end = addMonthsEndIso(start, 12);
    this.periodeMandatForm.patchValue({ dateDebut: start, dateFin: end });
    this.periodeMandatForm.controls.dateDebut.markAsDirty();
    this.periodeMandatForm.controls.dateFin.markAsDirty();
  }

  applyYearsFromStart(years: number): void {
    const start = this.periodeMandatForm.controls.dateDebut.value;
    if (!start || years <= 0) return;
    this.periodeMandatForm.patchValue({ dateFin: addMonthsEndIso(start, years * 12) });
    this.periodeMandatForm.controls.dateFin.markAsDirty();
  }

  applyFromPreviousMandate(years: number): void {
    const prev = this.previousMandatRef();
    if (!prev || years <= 0) return;
    const start = prev.nextDayIso;
    const end = addMonthsEndIso(start, years * 12);
    this.periodeMandatForm.patchValue({ dateDebut: start, dateFin: end });
    this.periodeMandatForm.controls.dateDebut.markAsDirty();
    this.periodeMandatForm.controls.dateFin.markAsDirty();
  }

  applyPreset(count: number): void {
    const bounds = this.mandateBounds();
    if (!bounds.valid) return;

    this.markExistingPhasesDeleted();
    this.phasesFormArray.clear();

    const drafts = generateEqualPhasesDraft(bounds.start, bounds.end, count);
    drafts.forEach(d => {
      this.phasesFormArray.push(
        this.buildPhaseGroup({
          id: null,
          nom: d.nom,
          dateDebut: d.dateDebut,
          dateFin: d.dateFin,
          dateDebutInscription: d.dateDebutInscription,
          dateFinInscription: d.dateFinInscription,
        })
      );
    });

    this.selectedPhaseIndex.set(drafts.length > 0 ? 0 : null);
  }

  clearAllPhases(): void {
    this.markExistingPhasesDeleted();
    this.phasesFormArray.clear();
    this.selectedPhaseIndex.set(null);
  }

  addPhaseFromGap(slot: { startDate: string; endDate: string }): void {
    const index = this.insertPhaseChronologically({
      id: null,
      nom: `Phase ${this.phasesFormArray.length + 1}`,
      dateDebut: slot.startDate,
      dateFin: slot.endDate,
      dateDebutInscription: slot.startDate,
      dateFinInscription: addMonthsEndIso(slot.startDate, 1, slot.endDate),
    });
    this.selectedPhaseIndex.set(index);
  }

  addNextAvailablePhase(): void {
    const slots = this.freeSlots();
    if (slots.length === 0) {
      this.toast.info('Toutes les dates du mandat sont déjà couvertes par des phases.');
      return;
    }
    this.addPhaseFromGap(slots[0]);
  }

  onRemovePhaseClick(index: number, event: Event): void {
    event.stopPropagation();
    this.removePhase(index);
  }

  removePhase(index: number): void {
    const phaseControl = this.phasesFormArray.at(index);
    const phaseId = phaseControl?.get('id')?.value;

    if (phaseId) {
      this.deletedPhaseIds.push(phaseId);
    }

    this.phasesFormArray.removeAt(index);

    const sel = this.selectedPhaseIndex();
    if (sel === index) {
      this.selectedPhaseIndex.set(null);
    } else if (sel !== null && sel > index) {
      this.selectedPhaseIndex.set(sel - 1);
    }
  }

  getNomError(): string | null {
    const ctrl = this.periodeMandatForm?.get('nom');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Nom du mandat' });
  }

  getStartDateError(): string | null {
    const ctrl = this.periodeMandatForm?.get('dateDebut');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Date de début' });
  }

  getEndDateError(): string | null {
    const ctrl = this.periodeMandatForm?.get('dateFin');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Date de fin' });
  }

  onSubmit(): void {
    this.formErrorService.clearServerErrors(this.periodeMandatForm);
    this.serverErrorMessage.set(null);

    if (this.periodeMandatForm.invalid) {
      this.periodeMandatForm.markAllAsTouched();
      const firstInvalidPhaseIdx = this.phasesFormArray.controls.findIndex(c => c.invalid);
      if (firstInvalidPhaseIdx !== -1) {
        this.selectedPhaseIndex.set(firstInvalidPhaseIdx);
      }
      this.cdr.markForCheck();
      this.toast.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl());
      return;
    }

    this.isLoading.set(true);
    const formValue = this.periodeMandatForm.getRawValue();
    const currentId = this.periodeMandatId();

    const createPhases: CreatePhaseModel[] = [];
    const updatePhases: UpdatePhaseModel[] = [];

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

    const statusValue = formValue.status || (formValue.estActif ? 'ACTIVE' : 'DRAFT');

    const payload: CreatePeriodeMandatModel = {
      nom: formValue.nom!.trim(),
      dateDebut: formValue.dateDebut!,
      dateFin: formValue.dateFin!,
      estActif: formValue.estActif || statusValue === 'ACTIVE',
      status: statusValue,
      calculatePhasesAutomatically: false,
      phases: !currentId && createPhases.length > 0 ? createPhases : undefined,
      createPhases: currentId && createPhases.length > 0 ? createPhases : undefined,
      updatePhases: currentId && updatePhases.length > 0 ? updatePhases : undefined,
      deletePhaseIds: currentId && this.deletedPhaseIds.length > 0 ? this.deletedPhaseIds : undefined,
    };

    const action$ = currentId
      ? this.periodeMandatHttpService.updatePeriodeMandat(currentId, payload)
      : this.periodeMandatHttpService.createPeriodeMandat(payload);

    action$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => {
        const action = currentId ? 'mise à jour' : 'créée';
        this.appStateService.refreshMandats().subscribe();
        this.toast.success(`La période de mandat a été ${action} avec succès.`);
        this.router.navigate(['/mandats', 'list']);
      },
      error: (err: unknown) => {
        const parsed = this.formErrorService.handleServerErrors(err, this.periodeMandatForm, {
          fallbackMessage: 'Une erreur est survenue lors de la sauvegarde de la période de mandat.',
        });
        this.serverErrorMessage.set(parsed.message);
        this.cdr.markForCheck();
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/mandats', 'list']);
  }

  private buildPhaseGroup(initial: {
    id: string | null;
    nom: string | null;
    dateDebut: string | null;
    dateFin: string | null;
    dateDebutInscription: string | null;
    dateFinInscription: string | null;
  }): FormGroup<PhaseFormGroup> {
    return this.fb.group<PhaseFormGroup>({
      id: this.fb.control<string | null>(initial.id),
      nom: this.fb.control<string | null>(initial.nom, Validators.required),
      dateDebut: this.fb.control<string | null>(initial.dateDebut, Validators.required),
      dateFin: this.fb.control<string | null>(initial.dateFin, Validators.required),
      dateDebutInscription: this.fb.control<string | null>(initial.dateDebutInscription),
      dateFinInscription: this.fb.control<string | null>(initial.dateFinInscription),
    });
  }

  private insertPhaseChronologically(initial: {
    id: string | null;
    nom: string | null;
    dateDebut: string | null;
    dateFin: string | null;
    dateDebutInscription: string | null;
    dateFinInscription: string | null;
  }): number {
    const newGroup = this.buildPhaseGroup(initial);
    const targetStart = initial.dateDebut ?? '';
    let insertAt = this.phasesFormArray.length;

    for (let i = 0; i < this.phasesFormArray.length; i++) {
      const existingStart = this.phasesFormArray.at(i).controls.dateDebut.value ?? '';
      if (targetStart && existingStart > targetStart) {
        insertAt = i;
        break;
      }
    }

    this.phasesFormArray.insert(insertAt, newGroup);
    return insertAt;
  }

  private markExistingPhasesDeleted(): void {
    this.phasesFormArray.controls.forEach(c => {
      const id = c.controls.id.value;
      if (id && !this.deletedPhaseIds.includes(id)) {
        this.deletedPhaseIds.push(id);
      }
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
            status:
              (periodeMandat.status as MandatStatus) ||
              (periodeMandat.estActif ? 'ACTIVE' : 'CLOSED_ARCHIVED'),
            calculatePhasesAutomatically: false,
            numberOfPhases: null,
          });

          this.phasesFormArray.clear();
          this.deletedPhaseIds = [];

          const sortedPhases = [...periodeMandat.phases].sort((a, b) =>
            this.dateArrayToString(a.dateDebut).localeCompare(this.dateArrayToString(b.dateDebut))
          );

          sortedPhases.forEach(phase => {
            this.phasesFormArray.push(
              this.buildPhaseGroup({
                id: phase.id,
                nom: phase.nom,
                dateDebut: this.dateArrayToString(phase.dateDebut),
                dateFin: this.dateArrayToString(phase.dateFin),
                dateDebutInscription: phase.dateDebutInscription
                  ? this.dateArrayToString(phase.dateDebutInscription)
                  : null,
                dateFinInscription: phase.dateFinInscription
                  ? this.dateArrayToString(phase.dateFinInscription)
                  : null,
              })
            );
          });

          const gapStart = this.route.snapshot.queryParamMap.get('gapStart');
          const gapEnd = this.route.snapshot.queryParamMap.get('gapEnd');
          if (gapStart && gapEnd && gapStart <= gapEnd) {
            const matchingSlot = this.freeSlots().find(
              slot => slot.startDate <= gapStart && slot.endDate >= gapEnd
            );
            if (matchingSlot) {
              this.addPhaseFromGap({ startDate: gapStart, endDate: gapEnd });
              return;
            }
          }

          this.selectedPhaseIndex.set(sortedPhases.length > 0 ? 0 : null);
        }
      });
  }

  private dateArrayToString(
    dateValue: [number, number, number] | number[] | string | null | undefined
  ): string {
    if (!dateValue) return '';
    if (typeof dateValue === 'string') return dateValue.slice(0, 10);
    if (!Array.isArray(dateValue) || dateValue.length < 3) return '';
    const [year, month, day] = dateValue;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}
