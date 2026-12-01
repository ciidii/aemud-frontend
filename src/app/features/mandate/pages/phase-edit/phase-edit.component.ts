import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideCalendarRange,
  LucideCheck,
  LucideFlagTriangleLeft,
  LucideFlagTriangleRight,
  LucideMegaphone,
  LucideTag,
} from '@lucide/angular';
import {catchError, finalize, forkJoin, of, startWith, Subscription, switchMap} from 'rxjs';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {ToastService} from '../../../../core/services/toast.service';
import {focusFirstInvalidControl, getControlError, hasControlError,} from '../../../../core/utils/form-error.utils';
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
import {
  TimelineOccupiedRange,
  TimelineRangePickerComponent,
  TimelineRangePreset,
} from '../../components/timeline-range-picker/timeline-range-picker.component';
import {MandateModel} from '../../models/mandate.model';
import {PhaseModel, UpdatePhaseModel} from '../../models/phase.model';
import {MandateHttpService} from '../../services/mandate-http.service';
import {PhaseHttpService} from '../../services/phase-http.service';
import {addDaysIso, addMonthsEndIso} from '../../utils/mandate-date.utils';

@Component({
  selector: 'app-phase-edit',
  imports: [
    DatePipe,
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
    TimelineRangePickerComponent,
    LucideTag,
    LucideCalendarRange,
    LucideFlagTriangleRight,
    LucideFlagTriangleLeft,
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
  readonly parentMandate = signal<MandateModel | null>(null);
  readonly serverErrorBanner = signal<string | null>(null);

  readonly phaseFormSnapshot = signal<{
    nom: string;
    dateDebut: string;
    dateFin: string;
    dateDebutInscription: string;
    dateFinInscription: string;
  }>({
    nom: '',
    dateDebut: '',
    dateFin: '',
    dateDebutInscription: '',
    dateFinInscription: '',
  });

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);

  readonly siblingOccupiedRanges = computed<readonly TimelineOccupiedRange[]>(() => {
    const mandat = this.parentMandate();
    const currentId = this.phaseId();
    if (!mandat?.phases?.length) return [];

    return mandat.phases
      .filter(p => p.id !== currentId)
      .map(p => ({
        id: p.id,
        label: p.nom,
        startDate: this.dateArrayToString(p.dateDebut),
        endDate: this.dateArrayToString(p.dateFin),
      }))
      .filter(item => item.startDate && item.endDate && item.startDate <= item.endDate);
  });

  readonly phasePickerBounds = computed(() => {
    const mandat = this.parentMandate();
    const snap = this.phaseFormSnapshot();
    const mStart = mandat ? this.dateArrayToString(mandat.dateDebut) : '';
    const mEnd = mandat ? this.dateArrayToString(mandat.dateFin) : '';

    const minDate = mStart
      ? snap.dateDebut && snap.dateDebut < mStart
        ? snap.dateDebut
        : mStart
      : snap.dateDebut
        ? addDaysIso(snap.dateDebut, -30)
        : '';

    const maxDate = mEnd
      ? snap.dateFin && snap.dateFin > mEnd
        ? snap.dateFin
        : mEnd
      : snap.dateFin
        ? addMonthsEndIso(snap.dateFin, 2)
        : '';

    return { minDate, maxDate, mandateStart: mStart, mandateEnd: mEnd };
  });

  readonly phasePresets = computed<readonly TimelineRangePreset[]>(() => {
    const snap = this.phaseFormSnapshot();
    const bounds = this.phasePickerBounds();
    const anchorStart = snap.dateDebut || bounds.mandateStart;
    if (!anchorStart) return [];

    const limit = bounds.mandateEnd || undefined;
    const presets: TimelineRangePreset[] = [
      { id: '1m', label: '1 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 1, limit) },
      { id: '3m', label: '3 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 3, limit) },
      { id: '6m', label: '6 mois', startDate: anchorStart, endDate: addMonthsEndIso(anchorStart, 6, limit) },
    ];

    if (bounds.mandateEnd && bounds.mandateEnd >= anchorStart) {
      presets.push({ id: 'mandat-end', label: 'Fin du mandat', startDate: anchorStart, endDate: bounds.mandateEnd });
    }

    return presets.filter(p => p.endDate >= p.startDate);
  });

  readonly campaignPresets = computed<readonly TimelineRangePreset[]>(() => {
    const snap = this.phaseFormSnapshot();
    if (!snap.dateDebut || !snap.dateFin || snap.dateDebut > snap.dateFin) return [];

    const d15 = addDaysIso(snap.dateDebut, 14);
    const d15End = d15 < snap.dateFin ? d15 : snap.dateFin;

    return [
      { id: '15d', label: '15 premiers j', startDate: snap.dateDebut, endDate: d15End },
      { id: '1m', label: '1er mois', startDate: snap.dateDebut, endDate: addMonthsEndIso(snap.dateDebut, 1, snap.dateFin) },
      { id: 'full', label: 'Toute la phase', startDate: snap.dateDebut, endDate: snap.dateFin },
    ];
  });

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => {
    const pmId = this.periodeMandatId();
    const list: UiBreadcrumbItem[] = [
      { label: 'Gouvernance' },
      { label: 'Mandats', link: '/mandats/list' },
    ];
    if (pmId) {
      list.push({ label: this.parentMandate()?.nom || 'Détails du mandat', link: `/mandats/${pmId}` });
    }
    list.push({ label: this.phaseData()?.nom ?? 'Modifier la phase' });
    return list;
  });

  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly phaseHttpService = inject(PhaseHttpService);
  private readonly mandateHttpService = inject(MandateHttpService);
  private readonly toast = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);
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

    this.phaseForm.valueChanges
      .pipe(startWith(this.phaseForm.getRawValue()), takeUntilDestroyed(this.destroyRef))
      .subscribe((val: Record<string, string | null | undefined>) => {
        this.serverErrorBanner.set(null);
        this.phaseFormSnapshot.set({
          nom: val['nom'] ?? '',
          dateDebut: val['dateDebut'] ?? '',
          dateFin: val['dateFin'] ?? '',
          dateDebutInscription: val['dateDebutInscription'] ?? '',
          dateFinInscription: val['dateFinInscription'] ?? '',
        });
      });

    this.phaseForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());

    this.routeSub = this.route.paramMap
      .pipe(
        switchMap(params => {
          const id = params.get('id');
          this.phaseId.set(id);
          if (!id) {
            this.toast.error('Identifiant de phase introuvable.');
            this.router.navigate(['/mandats', 'list']);
            return of(null);
          }
          const pmId = this.route.snapshot.queryParamMap.get('periodeMandatId');
          this.periodeMandatId.set(pmId);
          return forkJoin({
            phase: this.phaseHttpService.getPhaseById(id),
            mandat: pmId ? this.mandateHttpService.getMandateById(pmId).pipe(catchError(() => of(null))) : of(null),
          });
        })
      )
      .subscribe({
        next: result => {
          if (result?.mandat?.data) {
            this.parentMandate.set(result.mandat.data);
          }
          if (result?.phase?.data) {
            const phase = result.phase.data;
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
        error: (err: unknown) => {
          this.toast.fromApiError(err, 'Impossible de charger les données de la phase.');
          this.isLoading.set(false);
        },
      });
  }

  getNomError(): string | null {
    const ctrl = this.phaseForm?.get('nom');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Nom de la phase' });
  }

  getDatesError(): string | null {
    const startCtrl = this.phaseForm?.get('dateDebut');
    const endCtrl = this.phaseForm?.get('dateFin');
    if (hasControlError(startCtrl)) {
      return getControlError(startCtrl, { label: 'Date de début' });
    }
    if (hasControlError(endCtrl)) {
      return getControlError(endCtrl, { label: 'Date de fin' });
    }
    return null;
  }

  getCampaignDatesError(): string | null {
    const startCtrl = this.phaseForm?.get('dateDebutInscription');
    const endCtrl = this.phaseForm?.get('dateFinInscription');
    if (hasControlError(startCtrl)) {
      return getControlError(startCtrl, { label: 'Début des inscriptions' });
    }
    if (hasControlError(endCtrl)) {
      return getControlError(endCtrl, { label: 'Fin des inscriptions' });
    }
    return null;
  }

  onPhaseRangeChange(range: { startDate: string; endDate: string }): void {
    let regStart = (this.phaseForm.get('dateDebutInscription')?.value as string | null) || '';
    let regEnd = (this.phaseForm.get('dateFinInscription')?.value as string | null) || '';

    if (regStart) {
      if (regStart < range.startDate) regStart = range.startDate;
      if (regStart > range.endDate) regStart = '';
    }
    if (regEnd) {
      if (regEnd > range.endDate) regEnd = range.endDate;
      if (regEnd < range.startDate) regEnd = '';
    }
    if (regStart && regEnd && regStart > regEnd) {
      regStart = '';
      regEnd = '';
    }

    this.phaseForm.patchValue({
      dateDebut: range.startDate,
      dateFin: range.endDate,
      dateDebutInscription: regStart,
      dateFinInscription: regEnd,
    });
    this.phaseForm.get('dateDebut')?.markAsDirty();
    this.phaseForm.get('dateDebut')?.markAsTouched();
    this.phaseForm.get('dateFin')?.markAsDirty();
    this.phaseForm.get('dateFin')?.markAsTouched();
  }

  onCampaignRangeChange(range: { startDate: string; endDate: string }): void {
    this.phaseForm.patchValue({
      dateDebutInscription: range.startDate,
      dateFinInscription: range.endDate,
    });
    this.phaseForm.get('dateDebutInscription')?.markAsDirty();
    this.phaseForm.get('dateFinInscription')?.markAsDirty();
  }

  onCampaignClear(): void {
    this.phaseForm.patchValue({
      dateDebutInscription: '',
      dateFinInscription: '',
    });
    this.phaseForm.markAsDirty();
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
    this.formErrorService.clearServerErrors(this.phaseForm);
    this.serverErrorBanner.set(null);

    if (this.phaseForm.invalid || !id) {
      this.phaseForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toast.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl());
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
        error: (err: unknown) => {
          const parsed = this.formErrorService.handleServerErrors(err, this.phaseForm, {
            fallbackMessage: 'Une erreur est survenue lors de la mise à jour de la phase.',
          });
          this.serverErrorBanner.set(parsed.message);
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

  dateArrayToString(dateValue: [number, number, number] | number[] | string | null | undefined): string {
    if (!dateValue) return '';
    if (typeof dateValue === 'string') return dateValue.slice(0, 10);
    if (!Array.isArray(dateValue) || dateValue.length < 3) return '';
    const [year, month, day] = dateValue;
    const pad = (num: number) => (num < 10 ? '0' + num : '' + num);
    return `${year}-${pad(month)}-${pad(day)}`;
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }
}
