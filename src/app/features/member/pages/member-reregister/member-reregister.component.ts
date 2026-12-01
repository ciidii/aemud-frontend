import {CurrencyPipe, UpperCasePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {
  LucideArrowLeft,
  LucideAward,
  LucideBanknote,
  LucideCheck,
  LucideCheckCircle2,
  LucideGraduationCap,
  LucidePhone,
  LucideRefreshCw,
  LucideSearch,
  LucideShieldCheck,
  LucideUser,
} from '@lucide/angular';
import {catchError, debounceTime, distinctUntilChanged, forkJoin, of, Subject, switchMap, tap} from 'rxjs';
import {FieldOption, FormReferentials} from '../../../../core/models/form-schema.model';
import {MemberDataResponse, TypeInscription} from '../../../../core/models/member-data.model';
import {SearchParams} from '../../../../core/models/SearchParams';
import {AppStateService} from '../../../../core/services/app-state.service';
import {FormReferentialsService} from '../../../../core/services/form-referentials.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiSwitchComponent,
} from '../../../../shared/ui';
import {PeriodeMandatDto} from '../../../configuration/periode-mandat/models/periode-mandat.model';
import {PeriodeMandatHttpService} from '../../../configuration/periode-mandat/services/periode-mandat-http.service';
import {SystemSettingsService} from '../../../configuration/services/system-settings.service';
import {MemberHttpService, ReregisterMemberRequest} from '../../services/member.http.service';

@Component({
  selector: 'app-member-reregister',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    UpperCasePipe,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiEmptyStateComponent,
    LucideArrowLeft,
    LucideSearch,
    LucideUser,
    LucideGraduationCap,
    LucidePhone,
    LucideAward,
    LucideBanknote,
    LucideCheck,
    LucideCheckCircle2,
    LucideRefreshCw,
    LucideShieldCheck,
  ],
  templateUrl: './member-reregister.component.html',
})
export class MemberReregisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly memberHttpService = inject(MemberHttpService);
  private readonly formReferentialsService = inject(FormReferentialsService);
  private readonly mandatHttpService = inject(PeriodeMandatHttpService);
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly appStateService = inject(AppStateService);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Membres', link: '/members/list-members' },
    { label: 'Réinscription' },
  ];

  readonly canPayRegistrationFee = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canPayRegistrationFee();
  });

  // Mode sélection de membre (si aucun :id dans la route)
  readonly searchQuery = signal('');
  readonly searchResults = signal<MemberDataResponse[]>([]);
  readonly isSearching = signal(false);
  readonly hasSearched = signal(false);
  private readonly searchTrigger$ = new Subject<string>();

  // Dossier membre & référentiels
  readonly selectedMember = signal<MemberDataResponse | null>(null);
  readonly isLoading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly routeMemberId = signal<string | null>(null);

  readonly availableMandats = signal<PeriodeMandatDto[]>([]);
  readonly referentials = signal<FormReferentials | null>(null);
  readonly initialFee = signal(2000);
  readonly reregistrationFee = signal(1000);
  readonly selectedClubIds = signal<string[]>([]);
  readonly selectedCommissionIds = signal<string[]>([]);

  readonly registrationTypes = Object.values(TypeInscription);
  readonly paymentMethods = [
    { value: 'CASH', label: 'Espèces' },
    { value: 'WAVE', label: 'Wave' },
    { value: 'OM', label: 'Orange Money' },
    { value: 'FREE_MONEY', label: 'Free Money' },
    { value: 'BANK_TRANSFER', label: 'Virement bancaire' },
  ];

  readonly availableCommissionsForMember = computed<FieldOption[]>(() => {
    const refs = this.referentials();
    const member = this.selectedMember();
    if (!refs?.commissions) return [];
    const targetSection = member?.section;
    const baseOpen = refs.commissions.filter(c => !targetSection || !c.section || c.section === targetSection);
    const existingIds = new Set(baseOpen.map(c => c.value));
    const memberExtras = (member?.commissions ?? [])
      .filter(c => !existingIds.has(c.id))
      .map(c => ({ value: c.id, label: `${c.name} (Cooptation)` }));
    return [...baseOpen, ...memberExtras];
  });

  readonly reregisterForm: FormGroup = this.fb.group({
    phaseId: [null, Validators.required],
    registrationType: [TypeInscription.REINSCRIPTION, Validators.required],
    institutionName: [''],
    studiesDomain: [''],
    studiesLevel: [''],
    phoneNumber: [''],
    email: ['', Validators.email],
    addressInDakar: [''],
    addressToCampus: [''],
    holidayAddress: [''],
    maritalStatus: [''],
    bourseId: [''],
    coranLevel: [''],
    arabicProficiency: [''],
    statusPayment: [false],
    paymentAmount: [1000],
    paymentMethod: ['CASH'],
  });

  ngOnInit(): void {
    this.setupSearch();
    this.loadReferentialsAndSettings();

    this.reregisterForm
      .get('registrationType')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(type => {
        const defaultAmt = type === TypeInscription.INITIAL ? this.initialFee() : this.reregistrationFee();
        this.reregisterForm.patchValue({ paymentAmount: defaultAmt }, { emitEvent: false });
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      const id = params.get('id');
      this.routeMemberId.set(id);
      if (id) {
        this.loadMember(id);
      } else {
        this.selectedMember.set(null);
      }
    });
  }

  private loadReferentialsAndSettings(): void {
    forkJoin({
      refs: this.formReferentialsService.getFormReferentials().pipe(catchError(() => of(null))),
      mandats: this.mandatHttpService.getAllPeriodeMandats().pipe(catchError(() => of({ data: [] as PeriodeMandatDto[] }))),
      settings: this.systemSettingsService.getAllSettings().pipe(catchError(() => of([]))),
    }).subscribe(({ refs, mandats, settings }) => {
      if (refs) this.referentials.set(refs);
      const mandatsList = mandats.data ?? [];
      this.availableMandats.set(mandatsList);

      const initSetting = settings.find(s => s.key === 'REGISTRATION_FEE_INITIAL');
      if (initSetting?.value) {
        const val = parseFloat(initSetting.value);
        if (!isNaN(val) && val > 0) this.initialFee.set(val);
      }
      const reregSetting = settings.find(s => s.key === 'REGISTRATION_FEE_REREGISTRATION');
      if (reregSetting?.value) {
        const val = parseFloat(reregSetting.value);
        if (!isNaN(val) && val > 0) this.reregistrationFee.set(val);
      }

      if (this.selectedMember()) {
        this.preselectDefaultPhase(this.selectedMember()!);
      }
    });
  }

  loadMember(memberId: string): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.serverError.set(null);

    this.memberHttpService.getMemberById(memberId).subscribe({
      next: res => {
        const member = res.data;
        if (!member) {
          this.loadError.set('Membre introuvable.');
          this.isLoading.set(false);
          return;
        }
        this.selectedMember.set(member);
        this.patchFormFromMember(member);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.loadError.set('Impossible de charger le dossier de ce membre.');
        this.toast.fromApiError(err, 'Erreur lors du chargement du dossier membre.');
        this.isLoading.set(false);
      },
    });
  }

  selectCandidate(member: MemberDataResponse): void {
    this.loadMember(member.id);
  }

  clearSelectedMember(): void {
    this.selectedMember.set(null);
    this.serverError.set(null);
    if (this.routeMemberId()) {
      this.router.navigate(['/members/reregister']);
    }
  }

  private patchFormFromMember(member: MemberDataResponse): void {
    const hasHistory = (member.registrations?.length ?? 0) > 0;
    const defaultType = hasHistory ? TypeInscription.REINSCRIPTION : TypeInscription.INITIAL;
    const defaultAmount = defaultType === TypeInscription.INITIAL ? this.initialFee() : this.reregistrationFee();

    this.reregisterForm.patchValue({
      registrationType: defaultType,
      institutionName: member.academicInfo?.institutionName ?? '',
      studiesDomain: member.academicInfo?.studiesDomain ?? '',
      studiesLevel: member.academicInfo?.studiesLevel ?? '',
      phoneNumber: member.contactInfo?.numberPhone ?? '',
      email: member.contactInfo?.email ?? '',
      addressInDakar: member.addressInfo?.addressInDakar ?? '',
      addressToCampus: member.addressInfo?.addressToCampus ?? '',
      holidayAddress: member.addressInfo?.holidayAddress ?? '',
      maritalStatus: member.personalInfo?.maritalStatus ?? '',
      bourseId: member.bourse?.id ?? '',
      coranLevel: member.religiousKnowledge?.coranLevel ?? '',
      arabicProficiency: member.religiousKnowledge?.arabicProficiency ?? '',
      statusPayment: false,
      paymentAmount: defaultAmount,
      paymentMethod: 'CASH',
    });

    this.selectedClubIds.set((member.clubs ?? []).map(c => c.id));
    this.selectedCommissionIds.set((member.commissions ?? []).map(c => c.id));
    this.preselectDefaultPhase(member);
  }

  private preselectDefaultPhase(member: MemberDataResponse): void {
    const queryPhaseId = this.route.snapshot.queryParamMap.get('phaseId');
    const nextPhaseId = member.registrationOverview?.nextRegistrablePhase?.id;
    let fallbackPhaseId: string | null = null;
    for (const mandat of this.availableMandats()) {
      const current = mandat.phases?.find(p => p.status === 'CURRENT' || p.status === 'EXTENDED');
      if (current) {
        fallbackPhaseId = current.id;
        break;
      }
    }
    const targetPhaseId = queryPhaseId || nextPhaseId || fallbackPhaseId;
    if (targetPhaseId) {
      this.reregisterForm.patchValue({ phaseId: targetPhaseId }, { emitEvent: false });
    }
  }

  toggleClub(clubId: string): void {
    this.selectedClubIds.update(current =>
      current.includes(clubId) ? current.filter(id => id !== clubId) : [...current, clubId]
    );
  }

  toggleCommission(commissionId: string): void {
    this.selectedCommissionIds.update(current =>
      current.includes(commissionId) ? current.filter(id => id !== commissionId) : [...current, commissionId]
    );
  }

  onSearchInput(query: string): void {
    this.searchQuery.set(query);
    this.searchTrigger$.next(query);
  }

  private setupSearch(): void {
    this.searchTrigger$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(raw => {
          const keyword = raw.trim();
          if (keyword.length < 2) {
            this.isSearching.set(false);
            this.hasSearched.set(false);
            return of([] as MemberDataResponse[]);
          }

          this.isSearching.set(true);
          const section = this.sessionService.isGlobalScope()
            ? this.appStateService.restrictedSection()
            : this.sessionService.getRestrictedSection();

          const params: SearchParams = {
            page: 1,
            rpp: 8,
            keyword,
            segment: 'ALL',
            section,
            status: null,
            club: [],
            commission: [],
            paymentStatus: '',
            bourse: [],
            registrationStatus: null,
            mandatIds: [],
            phaseIds: [],
            registrationType: null,
            sortColumn: 'personalInfo.firstname',
            sortDirection: true,
          };

          return this.memberHttpService.searchMember(params).pipe(
            tap(() => {
              this.isSearching.set(false);
              this.hasSearched.set(true);
            }),
            switchMap(res => of(res.items ?? [])),
            catchError(() => {
              this.isSearching.set(false);
              this.hasSearched.set(true);
              return of([] as MemberDataResponse[]);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(items => this.searchResults.set(items));
  }

  onSubmit(): void {
    const member = this.selectedMember();
    if (!member || this.isSubmitting()) return;

    if (this.reregisterForm.invalid) {
      this.reregisterForm.markAllAsTouched();
      this.toast.validationWarning('Veuillez sélectionner une phase cible valide.');
      return;
    }

    const raw = this.reregisterForm.value;
    const payNow = this.canPayRegistrationFee() && Boolean(raw.statusPayment);

    const payload: ReregisterMemberRequest = {
      memberId: member.id,
      phaseId: raw.phaseId,
      registrationType: raw.registrationType,
      institutionName: raw.institutionName?.trim() ?? '',
      studiesDomain: raw.studiesDomain?.trim() ?? '',
      studiesLevel: raw.studiesLevel?.trim() ?? '',
      phoneNumber: raw.phoneNumber?.trim() || undefined,
      email: raw.email?.trim() || undefined,
      addressInDakar: raw.addressInDakar?.trim() ?? '',
      addressToCampus: raw.addressToCampus?.trim() ?? '',
      holidayAddress: raw.holidayAddress?.trim() ?? '',
      maritalStatus: raw.maritalStatus || undefined,
      bourseId: raw.bourseId ?? '',
      coranLevel: raw.coranLevel || undefined,
      arabicProficiency: raw.arabicProficiency || undefined,
      clubIds: this.selectedClubIds(),
      commissionIds: this.selectedCommissionIds(),
      statusPayment: payNow,
      paymentAmount: payNow ? Number(raw.paymentAmount) || undefined : undefined,
      paymentMethod: payNow ? raw.paymentMethod || 'CASH' : undefined,
    };

    this.isSubmitting.set(true);
    this.serverError.set(null);

    this.memberHttpService.reregisterMember(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toast.success(
          payNow
            ? `${this.getFullName(member)} réinscrit et frais encaissés avec succès.`
            : `${this.getFullName(member)} réinscrit avec succès.`
        );
        this.router.navigate(['/members/details', member.id]);
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        const parsed = this.toast.fromApiError(err, 'Échec de la réinscription.');
        this.serverError.set(parsed.message);
      },
    });
  }

  getFullName(member: MemberDataResponse): string {
    return `${member.personalInfo?.firstname || ''} ${member.personalInfo?.name || ''}`.trim() || 'Membre';
  }

  getPeriodeStatus(mandat: PeriodeMandatDto): 'PASSED' | 'CURRENT' | 'FUTURE' {
    if (mandat.estActif || mandat.status === 'ACTIVE') return 'CURRENT';
    const [year, month, day] = mandat.dateFin ?? [];
    if (!year) return 'PASSED';
    const endDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return endDate < today ? 'PASSED' : 'FUTURE';
  }
}
