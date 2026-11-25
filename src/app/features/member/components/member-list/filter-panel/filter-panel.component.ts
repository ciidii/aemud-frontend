import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Observable, Subject, filter, map, switchMap, takeUntil } from 'rxjs';
import { RegistrationStatus } from '../../../../../core/models/RegistrationModel';
import { MemberSegment } from '../../../../../core/models/SearchParams';
import { Club, Commission } from '../../../../../core/models/member-data.model';
import { AppStateService } from '../../../../../core/services/app-state.service';
import { CustomMultiselectComponent } from '../../../../../shared/components/custom-multiselect/custom-multiselect.component';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiControlDirective,
  UiDrawerComponent,
  UiFormFieldComponent,
  UiSectionComponent,
} from '../../../../../shared/ui';
import { PeriodeMandatHttpService } from '../../../../configuration/periode-mandat/services/periode-mandat-http.service';
import { PhaseHttpService } from '../../../../configuration/periode-mandat/services/phase-http.service';
import { BourseService } from '../../../../configuration/services/bourse.service';
import { ClubService } from '../../../../organisation/services/club.service';
import { CommissionService } from '../../../../organisation/services/commission.service';
import { MemberStateService } from '../../../services/member.state.service';

@Component({
  selector: 'app-filter-panel',
  imports: [
    ReactiveFormsModule,
    AsyncPipe,
    CustomMultiselectComponent,
    UiDrawerComponent,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiBadgeComponent,
    UiButtonDirective,
  ],
  templateUrl: './filter-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './filter-panel.component.scss',
})
export class FilterPanelComponent implements OnInit, OnDestroy {
  @Input() isOpen = false;
  @Output() closed = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<Record<string, unknown>>();
  @Output() resetFilters = new EventEmitter<void>();

  filterForm!: FormGroup;
  readonly activeSegment = signal<MemberSegment>('ALL');
  clubs$!: Observable<Club[]>;
  commissions$!: Observable<Commission[]>;
  bourses$!: Observable<{ id: number; name: string }[]>;
  phases$!: Observable<{ id: string; name: string }[]>;
  mandats$!: Observable<{ id: string; name: string }[]>;
  protected readonly RegistrationStatus = RegistrationStatus;

  private readonly formBuilder = inject(FormBuilder);
  private readonly memberStateService = inject(MemberStateService);
  private readonly clubService = inject(ClubService);
  private readonly commissionService = inject(CommissionService);
  private readonly bourseService = inject(BourseService);
  private readonly phaseService = inject(PhaseHttpService);
  private readonly appStateService = inject(AppStateService);
  private readonly mandatService = inject(PeriodeMandatHttpService);
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.filterForm = this.formBuilder.group({
      status: [null],
      paymentStatus: [null],
      registrationStatus: [null],
      club: [],
      commission: [],
      bourse: [],
      mandatIds: [],
      phaseIds: [],
    });

    this.memberStateService.searchMemberParamsObject$.pipe(takeUntil(this.destroy$)).subscribe(currentParams => {
      this.activeSegment.set(currentParams.segment ?? 'ALL');
      this.filterForm.patchValue(currentParams, { emitEvent: false });
    });

    this.clubs$ = this.clubService.getAllClubs();
    this.commissions$ = this.commissionService.getAllCommissions();
    this.bourses$ = this.bourseService
      .getAllBourses()
      .pipe(map(bourses => bourses.map(b => ({ id: b.id, name: b.libelle }))));
    this.phases$ = this.appStateService.activeMandat$.pipe(
      filter((mandat): mandat is NonNullable<typeof mandat> => mandat !== null),
      switchMap(mandat => this.phaseService.getMandatPhases(mandat.id)),
      map(phases => phases.map(p => ({ id: p.id, name: p.nom })))
    );
    this.mandats$ = this.mandatService
      .getAllPeriodeMandats()
      .pipe(map(response => response.data.map(m => ({ id: m.id, name: m.nom }))));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get segmentSubtitle(): string {
    switch (this.activeSegment()) {
      case 'STUDENTS':
        return 'Segment : Étudiants Actifs';
      case 'UNPAID_REGISTRATIONS':
        return 'Segment : À encaisser';
      case 'ALUMNI':
        return 'Segment : Réseau Alumni';
      case 'INACTIVE':
        return 'Segment : Inactifs';
      default:
        return 'Segment : Répertoire complet';
    }
  }

  onApply(): void {
    const formValue = this.filterForm.value as Record<string, unknown>;
    const transformedFilters: Record<string, unknown> = {};

    for (const [key, val] of Object.entries(formValue)) {
      transformedFilters[key] = val === '' ? null : val;
    }

    this.applyFilters.emit(transformedFilters);
    this.closed.emit();
  }

  onReset(): void {
    this.filterForm.reset({
      status: null,
      paymentStatus: null,
      registrationStatus: null,
      club: [],
      commission: [],
      bourse: [],
      mandatIds: [],
      phaseIds: [],
    });
    this.resetFilters.emit();
    this.closed.emit();
  }
}
