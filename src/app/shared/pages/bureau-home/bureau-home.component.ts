import {DecimalPipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {
  LucideAward,
  LucideBanknote,
  LucideCalendar,
  LucideCheck,
  LucideClock,
  LucideExternalLink,
  LucideGitBranch,
  LucideGraduationCap,
  LucideRefreshCw,
  LucideShield,
  LucideSlidersHorizontal,
  LucideTrendingUp,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import {catchError, forkJoin, of} from 'rxjs';
import {MemberDataResponse} from '../../../core/models/member-data.model';
import {RegistrationModel} from '../../../core/models/RegistrationModel';
import {SearchParams} from '../../../core/models/SearchParams';
import {AemudSection} from '../../../core/models/user.model';
import {AppStateService} from '../../../core/services/app-state.service';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {SystemSettingsService} from '../../../features/configuration/services/system-settings.service';
import {PeriodeMandatDto} from '../../../features/mandate/models/mandate.model';
import {
  MemberHttpService,
  MemberSegmentsSummary,
} from '../../../features/member/services/member.http.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiEmptyStateComponent,
  UiFormFieldComponent,
  UiKpiCardComponent,
  UiListComponent,
  UiListRowComponent,
  UiModalComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../ui';

type HomeSectionScopeFilter = 'GLOBAL' | AemudSection;

interface BureauQuickAction {
  id: string;
  title: string;
  description: string;
  route: string;
  queryParams?: Record<string, string>;
  icon: 'user-plus' | 'banknote' | 'users' | 'git-branch' | 'award' | 'shield' | 'settings';
  badge?: string;
  badgeVariant?: UiBadgeVariant;
  featured?: boolean;
}

/**
 * Page d'accueil opérationnelle du Bureau AEMUD (`/accueil`).
 * Adapte le ruban mandat/phase, la file d'encaissements et les raccourcis
 * métier selon les permissions et le périmètre de section de l'utilisateur.
 */
@Component({
  selector: 'app-bureau-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    LucideAward,
    LucideBanknote,
    LucideCalendar,
    LucideCheck,
    LucideClock,
    LucideExternalLink,
    LucideGitBranch,
    LucideGraduationCap,
    LucideRefreshCw,
    LucideShield,
    LucideSlidersHorizontal,
    LucideTrendingUp,
    LucideUserPlus,
    LucideUsers,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    UiControlDirective,
    UiEmptyStateComponent,
    UiFormFieldComponent,
    UiKpiCardComponent,
    UiListComponent,
    UiListRowComponent,
    UiModalComponent,
    UiPageHeaderComponent,
    UiPageShellComponent,
    UiSectionComponent,
    UiSkeletonComponent,
  ],
  templateUrl: './bureau-home.component.html',
})
export class BureauHomeComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly appStateService = inject(AppStateService);
  private readonly memberHttpService = inject(MemberHttpService);
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isGlobalScope = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.isGlobalScope();
  });
  readonly canAccessMembers = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessMembers();
  });
  readonly canCreateMember = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canCreateMember();
  });
  readonly canCreateRegistration = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('REGISTRATION_CREATE');
  });
  readonly canPayRegistrationFee = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canPayRegistrationFee();
  });
  readonly canAccessMandates = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessMandates();
  });
  readonly canAccessOrganisation = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessOrganisation();
  });
  readonly canAccessIam = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canManageUsers() || this.sessionService.canManageRoles();
  });
  readonly canAccessConfigurations = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.canAccessConfigurations();
  });

  readonly userRoleLabel = computed(() => {
    const user = this.sessionService.currentUser();
    return this.sessionService.getRoleLabel(user?.roles);
  });
  readonly scopeMeta = computed(() => this.sessionService.scopeMeta());

  readonly sectionFilter = this.appStateService.selectedSection;
  readonly activeMandat = signal<PeriodeMandatDto | null>(null);
  readonly segmentsSummary = signal<MemberSegmentsSummary | null>(null);
  readonly unpaidMembers = signal<MemberDataResponse[]>([]);
  readonly isLoading = signal(false);

  // Modale encaissement direct
  readonly isPayModalOpen = signal(false);
  readonly selectedMemberForPay = signal<MemberDataResponse | null>(null);
  readonly selectedRegForPay = signal<RegistrationModel | null>(null);
  readonly feeAmount = signal(2000);
  readonly feePaymentMethod = signal('CASH');
  readonly feeNotes = signal('');
  readonly isSubmittingFee = signal(false);

  private initialRegistrationFee = 2000;
  private reregistrationFee = 1000;

  readonly effectiveSectionParam = computed<AemudSection | null>(() => {
    if (!this.isGlobalScope()) {
      return this.sessionService.getRestrictedSection();
    }
    const chosen = this.sectionFilter();
    return chosen === 'GLOBAL' ? null : chosen;
  });

  readonly activeScopeLabel = computed(() => {
    const restricted = this.effectiveSectionParam();
    if (!restricted) return 'Vue Globale';
    return restricted === 'FEMININE' ? 'Section Féminine' : 'Section Masculine';
  });

  readonly activePhase = computed(() => {
    const mandat = this.activeMandat();
    if (!mandat?.phases?.length) return null;
    return (
      mandat.phases.find(p => p.status === 'CURRENT' || p.status === 'EXTENDED') ??
      mandat.phases[0]
    );
  });

  readonly phaseDeadlineLabel = computed(() => {
    const phase = this.activePhase();
    const rawDate = phase?.dateFinInscription ?? phase?.dateFin;
    if (!rawDate || rawDate.length < 3) return null;
    const [year, month, day] = rawDate;
    const target = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const formatted = target.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    if (diffDays > 1) return `Échéance le ${formatted} (dans ${diffDays} jours)`;
    if (diffDays === 1) return `Échéance demain (${formatted})`;
    if (diffDays === 0) return `Échéance aujourd’hui (${formatted})`;
    return `Clôturée depuis le ${formatted}`;
  });

  readonly unpaidCount = computed(() => this.segmentsSummary()?.unpaidRegistrationsCount ?? 0);
  readonly notRegisteredCount = computed(() => this.segmentsSummary()?.notRegisteredCount ?? 0);

  readonly quickActions = computed<BureauQuickAction[]>(() => {
    const items: BureauQuickAction[] = [];

    if (this.canCreateMember()) {
      items.push({
        id: 'enroll',
        title: 'Ajouter un membre',
        description: 'Créer une nouvelle fiche adhérent (avec inscription & paiement optionnels).',
        route: '/members/register-form',
        icon: 'user-plus',
        badge: 'Nouveau dossier',
        badgeVariant: 'brand',
        featured: true,
      });
    }

    if (this.canCreateRegistration()) {
      const notReg = this.notRegisteredCount();
      items.push({
        id: 'reregister',
        title: 'Réinscrire un membre',
        description: 'Renouveler l’adhésion d’un ancien avec mise à jour académique et paiement.',
        route: '/members/reregister',
        icon: 'users',
        badge: notReg > 0 ? `${notReg} non inscrit(s)` : 'À jour',
        badgeVariant: notReg > 0 ? 'info' : 'success',
      });
    }

    if (this.canAccessMembers()) {
      const notReg = this.notRegisteredCount();
      const unpaid = this.unpaidCount();
      items.push({
        id: 'not-registered',
        title: 'Non inscrits',
        description: 'Consulter les membres actifs non encore inscrits sur la phase en cours.',
        route: '/members/list-members',
        queryParams: {tab: 'not-registered'},
        icon: 'users',
        badge: notReg > 0 ? `${notReg} à inscrire` : 'Aucun',
        badgeVariant: notReg > 0 ? 'warning' : 'success',
      });

      items.push({
        id: 'unpaid',
        title: 'À encaisser',
        description: 'Régulariser les inscriptions et réinscriptions en attente.',
        route: '/members/list-members',
        queryParams: {tab: 'unpaid'},
        icon: 'banknote',
        badge: unpaid > 0 ? `${unpaid} en attente` : 'À jour',
        badgeVariant: unpaid > 0 ? 'warning' : 'success',
      });

      items.push({
        id: 'members',
        title: 'Répertoire des Membres',
        description: 'Annuaire complet, inscrits/non-inscrits, filtres avancés et exportation.',
        route: '/members/list-members',
        icon: 'users',
        badge: this.segmentsSummary() ? `${this.segmentsSummary()!.allCount} fiches` : undefined,
        badgeVariant: 'neutral',
      });
    }

    if (this.canAccessOrganisation()) {
      items.push({
        id: 'organisation',
        title: 'Clubs & Commissions',
        description: 'Gérer les organes associatifs et le suivi des membres.',
        route: '/organisation',
        icon: 'git-branch',
        badge: 'Vie associative',
        badgeVariant: 'info',
      });
    }

    if (this.canAccessMandates()) {
      items.push({
        id: 'mandates',
        title: 'Mandats & Phases',
        description: 'Calendrier du mandat, campagnes d’inscription et passation.',
        route: '/mandats/list',
        icon: 'award',
        badge: 'Gouvernance',
        badgeVariant: 'gold',
      });
    }

    if (this.canAccessIam()) {
      items.push({
        id: 'users',
        title: 'Utilisateurs & Accès',
        description: 'Comptes du Bureau, rôles et cloisonnement par section.',
        route: '/users',
        icon: 'shield',
        badge: 'Administration',
        badgeVariant: 'neutral',
      });
    }

    if (this.canAccessConfigurations()) {
      items.push({
        id: 'settings',
        title: 'Paramétrage',
        description: 'Bourses, formulaire d’adhésion, frais et apparence.',
        route: '/configurations',
        icon: 'settings',
      });
    }

    return items;
  });

  private initialized = false;

  constructor() {
    effect(() => {
      this.appStateService.selectedSection();
      if (this.initialized) {
        this.loadOperationalData();
      }
    });
  }

  ngOnInit(): void {
    this.initialized = true;
    this.appStateService.activeMandat$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(mandat => {
        this.activeMandat.set(mandat);
        this.loadOperationalData();
      });

    this.appStateService.loadInitialMandat().subscribe();
    this.loadFeeSettings();
  }

  onSectionFilterChange(next: HomeSectionScopeFilter): void {
    if (!this.isGlobalScope() || next === this.sectionFilter()) return;
    this.appStateService.setSelectedSection(next);
  }

  loadOperationalData(): void {
    if (!this.canAccessMembers()) {
      return;
    }

    this.isLoading.set(true);
    const section = this.effectiveSectionParam();
    const mandat = this.activeMandat();
    const searchPayload: SearchParams = {
      page: 1,
      rpp: 6,
      keyword: null,
      segment: 'UNPAID_REGISTRATIONS',
      section,
      status: null,
      club: [],
      commission: [],
      paymentStatus: '',
      bourse: [],
      registrationStatus: null,
      mandatIds: mandat ? [mandat.id] : [],
      phaseIds: [],
      registrationType: null,
      sortColumn: 'personalInfo.firstname',
      sortDirection: true,
    };

    forkJoin({
      summary: this.memberHttpService.getSegmentsSummary(section).pipe(catchError(() => of(null))),
      unpaid: this.memberHttpService.searchMember(searchPayload).pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({summary, unpaid}) => {
        this.segmentsSummary.set(summary);
        this.unpaidMembers.set(unpaid?.items ?? []);
        this.isLoading.set(false);
      });
  }

  openAction(action: BureauQuickAction): void {
    this.router.navigate([action.route], {queryParams: action.queryParams});
  }

  openMemberDetail(member: MemberDataResponse): void {
    this.router.navigate(['/members/details', member.id]);
  }

  getMemberFullName(member: MemberDataResponse): string {
    return `${member.personalInfo?.firstname || ''} ${member.personalInfo?.name || ''}`.trim() || 'Adhérent';
  }

  getMemberSubtitle(member: MemberDataResponse): string {
    const parts: string[] = [];
    if (member.memberNumber) parts.push(member.memberNumber);
    if (member.academicInfo?.institutionName) parts.push(member.academicInfo.institutionName);
    else if (member.contactInfo?.numberPhone) parts.push(member.contactInfo.numberPhone);
    return parts.join(' · ') || 'En attente de règlement';
  }

  getUnpaidRegistration(member: MemberDataResponse): RegistrationModel | null {
    const latest = member.registrationOverview?.latestRegistration;
    if (latest && !latest.statusPayment) {
      return latest;
    }
    const found = member.registrations?.find(r => !r.statusPayment);
    return found ?? null;
  }

  openQuickPayModal(member: MemberDataResponse, event: Event): void {
    event.stopPropagation();
    const reg = this.getUnpaidRegistration(member);
    if (!reg) {
      this.openMemberDetail(member);
      return;
    }
    this.selectedMemberForPay.set(member);
    this.selectedRegForPay.set(reg);
    this.feeAmount.set(
      reg.registrationType === 'INITIAL' ? this.initialRegistrationFee : this.reregistrationFee
    );
    this.feePaymentMethod.set('CASH');
    this.feeNotes.set('');
    this.isPayModalOpen.set(true);
  }

  closeQuickPayModal(): void {
    this.isPayModalOpen.set(false);
    this.selectedMemberForPay.set(null);
    this.selectedRegForPay.set(null);
  }

  onFeeAmountChange(val: number | string | null): void {
    const parsed = val === '' || val === null ? 0 : Number(val);
    this.feeAmount.set(Number.isFinite(parsed) ? parsed : 0);
  }

  submitQuickPay(): void {
    const reg = this.selectedRegForPay();
    const member = this.selectedMemberForPay();
    if (!reg || !member) return;

    const amount = this.feeAmount();
    if (!Number.isFinite(amount) || amount <= 0) {
      this.toast.validationWarning('Le montant doit être supérieur à 0 FCFA.');
      return;
    }

    this.isSubmittingFee.set(true);
    this.memberHttpService
      .payRegistrationFee(reg.id, {
        amount,
        paymentMethod: this.feePaymentMethod(),
        notes: this.feeNotes(),
      })
      .subscribe({
        next: () => {
          this.isSubmittingFee.set(false);
          this.closeQuickPayModal();
          this.toast.success(`Cotisation encaissée pour ${this.getMemberFullName(member)}.`);
          this.loadOperationalData();
        },
        error: (err: unknown) => {
          this.isSubmittingFee.set(false);
          this.toast.fromApiError(err, "Impossible d'enregistrer cet encaissement.");
        },
      });
  }

  private loadFeeSettings(): void {
    this.systemSettingsService
      .getAllSettings()
      .pipe(catchError(() => of([])))
      .subscribe(settings => {
        const initSetting = settings.find(s => s.key === 'REGISTRATION_FEE_INITIAL');
        if (initSetting?.value) {
          const val = parseFloat(initSetting.value);
          if (!isNaN(val) && val > 0) this.initialRegistrationFee = val;
        }
        const reregSetting = settings.find(s => s.key === 'REGISTRATION_FEE_REREGISTRATION');
        if (reregSetting?.value) {
          const val = parseFloat(reregSetting.value);
          if (!isNaN(val) && val > 0) this.reregistrationFee = val;
        }
      });
  }
}
