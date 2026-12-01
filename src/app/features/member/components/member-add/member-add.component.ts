import {HttpClient} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {catchError, forkJoin, of} from 'rxjs';
import {environment} from '../../../../../environments/environment';
import {FormSchema} from '../../../../core/models/form-schema.model';
import {ResponseEntityApi} from '../../../../core/models/response-entity-api';
import {AppStateService} from '../../../../core/services/app-state.service';
import {FormReferentialsService} from '../../../../core/services/form-referentials.service';
import {FormSchemaService} from '../../../../core/services/form-schema.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {DynamicFormComponent} from '../../../../shared/components/dynamic-form/dynamic-form.component';
import {
  UiBreadcrumbItem,
  UiControlDirective,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiSwitchComponent,
} from '../../../../shared/ui';
import {PeriodeMandatDto} from '../../../configuration/periode-mandat/models/periode-mandat.model';
import {
  PeriodeMandatHttpService,
} from '../../../configuration/periode-mandat/services/periode-mandat-http.service';
import {SystemSettingsService} from '../../../configuration/services/system-settings.service';

@Component({
  selector: 'app-member-add',
  imports: [
    FormsModule,
    DynamicFormComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiSkeletonComponent,
    UiErrorStateComponent,
  ],
  templateUrl: './member-add.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./member-add.component.scss'],
})
export class MemberAddComponent implements OnInit {
  private readonly formSchemaService = inject(FormSchemaService);
  private readonly formReferentialsService = inject(FormReferentialsService);
  private readonly mandatHttpService = inject(PeriodeMandatHttpService);
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly appStateService = inject(AppStateService);
  private readonly sessionService = inject(SessionService);
  private readonly http = inject(HttpClient);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild(DynamicFormComponent) dynamicForm?: DynamicFormComponent;

  readonly schema = signal<FormSchema | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly isSubmitting = signal<boolean>(false);

  // Inscription & paiement optionnels dès l'ajout du membre
  readonly availableMandats = signal<PeriodeMandatDto[]>([]);
  readonly activeMandat = signal<PeriodeMandatDto | null>(null);
  readonly registerNow = signal<boolean>(true);
  readonly paymentPaid = signal<boolean>(false);
  readonly paymentAmount = signal<number>(2000);
  readonly paymentMethod = signal<string>('CASH');
  readonly paymentMethods = [
    { value: 'CASH', label: 'Espèces' },
    { value: 'WAVE', label: 'Wave' },
    { value: 'OM', label: 'Orange Money' },
    { value: 'FREE_MONEY', label: 'Free Money' },
    { value: 'BANK_TRANSFER', label: 'Virement bancaire' },
  ];

  readonly activePhaseName = computed<string | null>(() => {
    const mandat = this.activeMandat();
    const activePhase = mandat?.phases?.find(p => p.status === 'CURRENT' || p.status === 'EXTENDED');
    if (activePhase) return activePhase.nom;
    for (const m of this.availableMandats()) {
      const ph = m.phases?.find(p => p.status === 'CURRENT' || p.status === 'EXTENDED');
      if (ph) return ph.nom;
    }
    return null;
  });

  readonly canCreateRegistration = computed(() =>
    this.sessionService.hasPermission('REGISTRATION_CREATE')
  );
  readonly canPayRegistrationFee = computed(() =>
    this.sessionService.canPayRegistrationFee()
  );

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Gestion' },
    { label: 'Membres', link: '/members/list-members' },
    { label: 'Nouveau membre' },
  ];

  ngOnInit(): void {
    this.loadSchemaAndData();
    this.loadAvailableMandats();
    this.loadFeeSettings();
    this.appStateService.activeMandat$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(m => this.activeMandat.set(m));
    this.appStateService.loadInitialMandat().subscribe();
    if (!this.canCreateRegistration()) {
      this.registerNow.set(false);
    }
  }

  private loadFeeSettings(): void {
    this.systemSettingsService
      .getAllSettings()
      .pipe(catchError(() => of([])))
      .subscribe(settings => {
        const initFee = settings.find(s => s.key === 'REGISTRATION_FEE_INITIAL');
        if (initFee?.value) {
          const val = parseFloat(initFee.value);
          if (!isNaN(val) && val > 0) this.paymentAmount.set(val);
        }
      });
  }

  loadSchemaAndData(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    forkJoin({
      schema: this.formSchemaService.getFormSchema(),
      referentials: this.formReferentialsService.getFormReferentials(),
    }).subscribe({
      next: ({ schema, referentials }) => {
        this.schema.set(this.formReferentialsService.applyReferentialsToSchema(schema, referentials));
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        const msg = "Impossible de charger le formulaire d'inscription et ses référentiels.";
        this.loadError.set(msg);
        this.toastService.fromApiError(err, msg);
        this.isLoading.set(false);
      },
    });
  }

  onFormSubmit(payload: Record<string, unknown>): void {
    this.isSubmitting.set(true);
    const apiUrl = `${environment.API_URL}/members/enroll`;

    const isStudent = payload['isStudent'] !== undefined ? Boolean(payload['isStudent']) : true;
    const willRegister = isStudent && this.canCreateRegistration() && this.registerNow();
    const willPay = willRegister && this.canPayRegistrationFee() && this.paymentPaid();

    const formattedPayload = {
      ...payload,
      firstname: payload['firstname'],
      lastname: payload['lastname'] || payload['name'] || '',
      phoneNumber: payload['phoneNumber'] || payload['numberPhone'] || '',
      isStudent,
      dynamicAttributes: payload['dynamicAttributes'] || {},
      registerNow: willRegister,
      paymentPaid: willPay,
      paymentAmount: willPay ? Number(this.paymentAmount()) || undefined : undefined,
      paymentMethod: willPay ? this.paymentMethod() : undefined,
    };

    this.http.post<ResponseEntityApi<{ id?: string }>>(apiUrl, formattedPayload).subscribe({
      next: response => {
        this.isSubmitting.set(false);
        this.dynamicForm?.clearDraft(false);
        if (!isStudent) {
          this.toastService.success('Membre Alumni enregistré avec succès !');
        } else if (!willRegister) {
          this.toastService.success('Fiche membre créée (sans inscription immédiate).');
        } else if (willPay) {
          this.toastService.success('Membre créé, inscrit et frais encaissés !');
        } else {
          this.toastService.success('Membre créé et inscrit sur la phase active.');
        }
        const createdMember = response.data;
        if (createdMember?.id) {
          this.router.navigate(['/members/details', createdMember.id]);
        } else {
          this.router.navigate(['/members/list-members']);
        }
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        if (this.dynamicForm) {
          this.dynamicForm.applyServerErrors(err);
        } else {
          this.toastService.fromApiError(err, "Une erreur est survenue lors de l'enregistrement du membre.");
        }
      },
    });
  }

  private loadAvailableMandats(): void {
    this.mandatHttpService
      .getAllPeriodeMandats()
      .pipe(catchError(() => of({ data: [] as PeriodeMandatDto[] })))
      .subscribe(res => {
        this.availableMandats.set(res.data ?? []);
      });
  }
}
