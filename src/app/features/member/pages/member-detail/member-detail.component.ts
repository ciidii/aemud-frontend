import {BreakpointObserver} from '@angular/cdk/layout';
import {CurrencyPipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
  inject,
  OnInit,
  signal,
  ViewChild
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideArrowLeft,
  LucideAward,
  LucideBanknote,
  LucideBookOpen,
  LucideBriefcase,
  LucideCalendarRange,
  LucideCheck,
  LucideCircleCheck,
  LucideCopy,
  LucideDownload,
  LucideEllipsisVertical,
  LucideGraduationCap,
  LucideMapPin,
  LucideMessageCircle,
  LucidePencil,
  LucidePhone,
  LucidePrinter,
  LucideReceipt,
  LucideRefreshCw,
  LucideShieldCheck,
  LucideSlidersHorizontal,
  LucideTrash,
  LucideUser,
  LucideUserPlus,
  LucideWallet,
} from '@lucide/angular';
import {filter, forkJoin, map, shareReplay, take} from 'rxjs';
import {BourseModel} from '../../../../core/models/bourse.model';
import {FormSchema} from '../../../../core/models/form-schema.model';
import {
  AcademicInfoRequest,
  AddressInfoRequest,
  ArabicProficiency,
  ContactInfoRequest,
  CORAN_LEVEL,
  Knowledge,
  MemberDataResponse,
  MembershipInfo,
  PersonalInfo,
  ReligiousKnowledge,
} from '../../../../core/models/member-data.model';
import {RegistrationModel} from '../../../../core/models/RegistrationModel';
import {SearchParams} from '../../../../core/models/SearchParams';
import {MandateTimelineItem, RegistrationOverview} from '../../../../core/models/timeline.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {FormReferentialsService} from '../../../../core/services/form-referentials.service';
import {FormSchemaService} from '../../../../core/services/form-schema.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {normalizePhoneToE164} from '../../../../core/utils/phone.utils';
import {DynamicFormComponent} from '../../../../shared/components/dynamic-form/dynamic-form.component';
import {
  UiAccordionComponent,
  UiAccordionItemComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiCardComponent,
  UiControlDirective,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiListComponent,
  UiListRowComponent,
  UiModalComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {PeriodeMandatDto} from '../../../configuration/periode-mandat/models/periode-mandat.model';
import {PhaseModel} from '../../../configuration/periode-mandat/models/phase.model';
import {SystemSettingsService} from '../../../configuration/services/system-settings.service';
import {ExportModalComponent} from '../../components/member-list/export-modal/export-modal.component';
import {MemberHttpService} from '../../services/member.http.service';
import {
  AcademicAndMembershipData,
  EditAcademicInfoModalComponent
} from './edit-academic-info-modal/edit-academic-info-modal.component';
import {AddressInfo, EditAddressInfoModalComponent} from './edit-address-info-modal/edit-address-info-modal.component';
import {EditBourseInfoModalComponent} from './edit-bourse-info-modal/edit-bourse-info-modal.component';
import {
  ContactEditData,
  EditContactInfoModalComponent
} from './edit-contact-info-modal/edit-contact-info-modal.component';
import {
  EditEngagementsModalComponent,
  EngagementsData
} from './edit-engagements-modal/edit-engagements-modal.component';
import {EditPersonalInfoModalComponent} from './edit-personal-info-modal/edit-personal-info-modal.component';
import {
  EditReligiousKnowledgeModalComponent
} from './edit-religious-knowledge-modal/edit-religious-knowledge-modal.component';
import {ReregisterModalComponent} from './reregister-modal/reregister-modal.component';

@Component({
  selector: 'app-member-detail',
  imports: [
    CurrencyPipe,
    FormsModule,
    ReregisterModalComponent,
    ExportModalComponent,
    EditPersonalInfoModalComponent,
    EditContactInfoModalComponent,
    EditAcademicInfoModalComponent,
    EditEngagementsModalComponent,
    EditReligiousKnowledgeModalComponent,
    EditAddressInfoModalComponent,
    EditBourseInfoModalComponent,
    DynamicFormComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiSectionComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiListComponent,
    UiListRowComponent,
    UiAccordionComponent,
    UiAccordionItemComponent,
    UiCalloutComponent,
    UiCardComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiControlDirective,
    UiModalComponent,
    UiFormFieldComponent,
    LucideArrowLeft,
    LucidePhone,
    LucideMessageCircle,
    LucidePencil,
    LucideEllipsisVertical,
    LucideRefreshCw,
    LucideDownload,
    LucideTrash,
    LucideCopy,
    LucideBriefcase,
    LucideUser,
    LucideMapPin,
    LucideGraduationCap,
    LucideShieldCheck,
    LucideBookOpen,
    LucideAward,
    LucideSlidersHorizontal,
    LucideCalendarRange,
    LucideCheck,
    LucideCircleCheck,
    LucideWallet,
    LucidePrinter,
    LucideReceipt,
    LucideBanknote,
    LucideUserPlus,
  ],
  templateUrl: './member-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './member-detail.component.scss',
})
export class MemberDetailComponent implements OnInit {
  readonly member = signal<MemberDataResponse | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly registrationOverview = signal<RegistrationOverview | null>(null);
  readonly timeline = signal<MandateTimelineItem[] | null>(null);
  readonly isTimelineLoading = signal(false);

  readonly activeTab = signal<string>('profil');
  readonly isActionsDropdownOpen = signal(false);
  readonly isMobileActionsModalOpen = signal(false);

  private readonly breakpointObserver = inject(BreakpointObserver);
  readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 767.98px)').pipe(map(state => state.matches)),
    {initialValue: this.breakpointObserver.isMatched('(max-width: 767.98px)')}
  );

  @ViewChild(DynamicFormComponent) editFullMemberForm?: DynamicFormComponent;

  readonly isReregisterModalOpen = signal(false);
  readonly isSavingReregister = signal(false);
  readonly reregisterError = signal<string | null>(null);
  readonly isDeleteModalOpen = signal(false);
  readonly isExportModalOpen = signal(false);
  readonly isEditPersonalInfoModalOpen = signal(false);
  readonly isEditContactInfoModalOpen = signal(false);
  readonly isEditAcademicInfoModalOpen = signal(false);
  readonly isEditEngagementsModalOpen = signal(false);
  readonly isEditReligiousKnowledgeModalOpen = signal(false);
  readonly isEditAddressInfoModalOpen = signal(false);
  readonly isEditBourseInfoModalOpen = signal(false);

  // Fee payment modal
  readonly isPayFeeModalOpen = signal(false);
  readonly selectedRegistrationForFee = signal<RegistrationModel | null>(null);
  readonly feeAmount = signal<number>(2000);
  readonly feeAmountError = signal<string | null>(null);
  readonly feePaymentMethod = signal<string>('CASH');
  readonly feeNotes = signal<string>('');
  readonly isSubmittingFee = signal(false);
  readonly isReceiptModalOpen = signal(false);
  readonly receiptRegistration = signal<RegistrationModel | null>(null);
  private initialRegistrationFee = 2000;
  private reregistrationFee = 1000;

  // Full Member Dynamic Form Edit
  readonly isEditFullMemberModalOpen = signal(false);
  readonly fullMemberSchema = signal<FormSchema | null>(null);
  readonly prefilledMemberValues = signal<Record<string, unknown>>({});
  readonly isUpdatingMember = signal(false);

  // Change Status modal
  readonly isChangeStatusModalOpen = signal(false);
  readonly selectedNewStatus = signal<string>('ACTIVE');
  readonly isUpdatingStatus = signal(false);
  readonly statusOptions = [
    { value: 'ACTIVE', label: 'Étudiant Actif', hint: 'Étudiant poursuivant son cursus' },
    { value: 'ALUMNI', label: 'Alumni / Diplômé', hint: 'Diplômé / Insertion professionnelle' },
    { value: 'INACTIVE', label: 'Inactif', hint: "Adhérent n'ayant pas renouvelé son inscription" },
    { value: 'SUSPENDED', label: 'Suspendu', hint: 'Adhésion suspendue temporairement' },
    { value: 'HONORARY', label: "Membre d'Honneur", hint: "Membre bienfaiteur d'honneur" },
  ];

  readonly availableMandats = signal<PeriodeMandatDto[]>([]);
  readonly activeMandat = signal<PeriodeMandatDto | null>(null);
  searchParamsForExport: Partial<SearchParams> = {};

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Gestion' },
    { label: 'Membres', link: '/members/list-members' },
    { label: this.member() ? this.getFullName(this.member()!) : 'Fiche membre' },
  ]);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly memberHttpService = inject(MemberHttpService);
  private readonly formSchemaService = inject(FormSchemaService);
  private readonly formReferentialsService = inject(FormReferentialsService);
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly appStateService = inject(AppStateService);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);
  private memberId: string | null = null;

  readonly canUpdateMember = computed(() => this.sessionService.canUpdateMember());
  readonly canDeleteMember = computed(() => this.sessionService.canDeleteMember());
  readonly canExportMembers = computed(() => this.sessionService.canExportMembers());
  readonly canCreateRegistration = computed(() => this.sessionService.hasPermission('REGISTRATION_CREATE'));
  readonly canPayRegistrationFee = computed(() => this.sessionService.canPayRegistrationFee());
  readonly hasMoreActions = computed(
    () => this.canUpdateMember() || this.canExportMembers() || this.canDeleteMember()
  );

  getStatusBadge(member: MemberDataResponse): { label: string; variant: UiBadgeVariant } {
    if (member.status === 'ALUMNI') {
      return { label: 'Alumni / Diplômé', variant: 'gold' };
    }
    if (member.status === 'INACTIVE') {
      return { label: 'Inactif', variant: 'neutral' };
    }
    if (member.status === 'SUSPENDED') {
      return { label: 'Suspendu', variant: 'danger' };
    }
    return { label: 'Étudiant Actif', variant: 'success' };
  }

  isAlumni(member?: MemberDataResponse | null): boolean {
    return member?.status === 'ALUMNI';
  }

  getFullName(member: MemberDataResponse): string {
    const f = member.personalInfo?.firstname || '';
    const n = member.personalInfo?.name || '';
    return `${f} ${n}`.trim() || 'Fiche Membre';
  }

  getWhatsAppUrl(phone?: string): string {
    if (!phone) return '#';
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.length === 9 && !clean.startsWith('221')) {
      clean = '221' + clean;
    }
    return `https://wa.me/${clean}`;
  }

  ngOnInit(): void {
    this.memberId = this.route.snapshot.paramMap.get('id');
    if (this.memberId) {
      this.searchParamsForExport = { keyword: this.memberId };
      this.loadData();
    } else {
      this.isLoading.set(false);
      this.loadError.set('Identifiant de membre manquant.');
      this.toast.error('ID de membre manquant.');
    }
    this.loadFeeSettings();
  }

  private loadFeeSettings(): void {
    this.systemSettingsService.getAllSettings().subscribe({
      next: settings => {
        const initFee = settings.find(s => s.key === 'REGISTRATION_FEE_INITIAL');
        if (initFee?.value) {
          const val = parseFloat(initFee.value);
          if (!isNaN(val) && val > 0) this.initialRegistrationFee = val;
        }
        const reregFee = settings.find(s => s.key === 'REGISTRATION_FEE_REREGISTRATION');
        if (reregFee?.value) {
          const val = parseFloat(reregFee.value);
          if (!isNaN(val) && val > 0) this.reregistrationFee = val;
        }
      },
      error: () => {
        /* fallback defaults retained */
      },
    });
  }

  openEditPersonalInfoModal(): void {
    this.isEditPersonalInfoModalOpen.set(true);
  }
  closeEditPersonalInfoModal(): void {
    this.isEditPersonalInfoModalOpen.set(false);
  }
  handleSavePersonalInfo(updatedInfo: PersonalInfo): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const payload = this.buildBaseUpdatePayload(current, {
      personalInfo: {
        ...updatedInfo,
        birthday: this.formatBirthdayForApi(updatedInfo.birthday) || null,
        maritalStatus: updatedInfo.maritalStatus || null,
      },
    });
    this.persistMemberUpdate(
      payload,
      'Informations personnelles mises à jour.',
      () => this.closeEditPersonalInfoModal()
    );
  }

  openEditContactInfoModal(): void {
    this.isEditContactInfoModalOpen.set(true);
  }
  closeEditContactInfoModal(): void {
    this.isEditContactInfoModalOpen.set(false);
  }
  handleSaveContactInfo(updatedInfo: ContactEditData): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const { addressInDakar, addressOnCampus, ...contactFields } = updatedInfo;
    const normalizedContact: ContactInfoRequest = {
      ...contactFields,
      numberPhone: normalizePhoneToE164(contactFields.numberPhone),
      personToCalls: (contactFields.personToCalls || []).map(person => ({
        ...person,
        requiredNumberPhone: normalizePhoneToE164(person.requiredNumberPhone),
        optionalNumberPhone: person.optionalNumberPhone ? normalizePhoneToE164(person.optionalNumberPhone) : '',
      })),
    };
    const addressInfo: AddressInfoRequest = {
      addressInDakar: addressInDakar ?? current.addressInfo?.addressInDakar ?? '',
      addressToCampus: addressOnCampus ?? current.addressInfo?.addressToCampus ?? '',
      holidayAddress: current.addressInfo?.holidayAddress ?? '',
    };
    const payload = this.buildBaseUpdatePayload(current, {
      contactInfo: normalizedContact,
      addressInfo,
    });
    this.persistMemberUpdate(
      payload,
      'Informations de contact mises à jour.',
      () => this.closeEditContactInfoModal()
    );
  }

  openEditAcademicInfoModal(): void {
    this.isEditAcademicInfoModalOpen.set(true);
  }
  closeEditAcademicInfoModal(): void {
    this.isEditAcademicInfoModalOpen.set(false);
  }
  handleSaveAcademicInfo(updatedInfo: AcademicAndMembershipData): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const { institutionName, studiesDomain, studiesLevel, ...membershipInfo } = updatedInfo;
    const academicInfo: AcademicInfoRequest = { institutionName, studiesDomain, studiesLevel };
    const payload = this.buildBaseUpdatePayload(current, {
      academicInfo,
      membershipInfo: membershipInfo as MembershipInfo,
    });
    this.persistMemberUpdate(
      payload,
      'Informations académiques mises à jour.',
      () => this.closeEditAcademicInfoModal()
    );
  }

  openEditEngagementsModal(): void {
    this.isEditEngagementsModalOpen.set(true);
  }
  closeEditEngagementsModal(): void {
    this.isEditEngagementsModalOpen.set(false);
  }
  handleSaveEngagements(engagementsData: EngagementsData): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const payload = this.buildBaseUpdatePayload(current, {
      clubs: engagementsData.clubIds ?? [],
      commissions: engagementsData.commissionIds ?? [],
    });
    this.persistMemberUpdate(
      payload,
      'Engagements associatifs mis à jour.',
      () => this.closeEditEngagementsModal()
    );
  }

  openEditAddressInfoModal(): void {
    this.isEditAddressInfoModalOpen.set(true);
  }
  closeEditAddressInfoModal(): void {
    this.isEditAddressInfoModalOpen.set(false);
  }
  handleSaveAddressInfo(updatedInfo: AddressInfo): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const addressInfo: AddressInfoRequest = {
      addressInDakar: updatedInfo.addressInDakar,
      addressToCampus: updatedInfo.addressToCampus,
      holidayAddress: updatedInfo.holidayAddress ?? current.addressInfo?.holidayAddress ?? '',
    };
    const payload = this.buildBaseUpdatePayload(current, { addressInfo });
    this.persistMemberUpdate(
      payload,
      'Adresse mise à jour.',
      () => this.closeEditAddressInfoModal()
    );
  }

  openEditBourseInfoModal(): void {
    this.isEditBourseInfoModalOpen.set(true);
  }
  closeEditBourseInfoModal(): void {
    this.isEditBourseInfoModalOpen.set(false);
  }
  handleSaveBourseInfo(selectedBourse: BourseModel | null): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const bourseId =
      selectedBourse?.id !== undefined && selectedBourse?.id !== null ? String(selectedBourse.id) : null;
    const payload = this.buildBaseUpdatePayload(current, { bourse: bourseId });
    this.persistMemberUpdate(
      payload,
      'Bourse mise à jour.',
      () => this.closeEditBourseInfoModal()
    );
  }

  openEditReligiousKnowledgeModal(): void {
    this.isEditReligiousKnowledgeModalOpen.set(true);
  }
  closeEditReligiousKnowledgeModal(): void {
    this.isEditReligiousKnowledgeModalOpen.set(false);
  }
  handleSaveReligiousKnowledge(updated: ReligiousKnowledge): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    const payload = this.buildBaseUpdatePayload(current, {
      religiousKnowledge: {
        arabicProficiency: updated.arabicProficiency,
        coranLevel: updated.coranLevel,
        aqida: updated.aqida ?? [],
        fiqhs: updated.fiqhs ?? updated.fiqh ?? [],
      },
    });
    this.persistMemberUpdate(
      payload,
      'Connaissances religieuses mises à jour.',
      () => this.closeEditReligiousKnowledgeModal()
    );
  }

  getPersonalEditInitialData(member: MemberDataResponse): PersonalInfo {
    const birthdayStr = this.formatBirthdayForApi(member.personalInfo?.birthday);
    return {
      name: member.personalInfo?.name || '',
      firstname: member.personalInfo?.firstname || '',
      nationality: member.personalInfo?.nationality || '',
      gender: member.personalInfo?.gender || '',
      birthday: (birthdayStr || '') as unknown as number[],
      maritalStatus: member.personalInfo?.maritalStatus || ('' as unknown as PersonalInfo['maritalStatus']),
    };
  }

  getContactEditInitialData(member: MemberDataResponse): ContactEditData {
    return {
      numberPhone: member.contactInfo?.numberPhone || '',
      email: member.contactInfo?.email || '',
      personToCalls: member.contactInfo?.personToCalls || [],
      addressInDakar: member.addressInfo?.addressInDakar || '',
      addressOnCampus: member.addressInfo?.addressToCampus || '',
    };
  }

  getAcademicEditInitialData(member: MemberDataResponse): AcademicAndMembershipData {
    return {
      institutionName: member.academicInfo?.institutionName || '',
      studiesDomain: member.academicInfo?.studiesDomain || '',
      studiesLevel: member.academicInfo?.studiesLevel || '',
      legacyInstitution: member.membershipInfo?.legacyInstitution || '',
      bacSeries: member.membershipInfo?.bacSeries || '',
      bacMention: member.membershipInfo?.bacMention || '',
      yearOfBac: member.membershipInfo?.yearOfBac || '',
      aemudCourses: member.membershipInfo?.aemudCourses || '',
      otherCourses: member.membershipInfo?.otherCourses || '',
      participatedActivity: member.membershipInfo?.participatedActivity || '',
      politicOrganisation: member.membershipInfo?.politicOrganisation || '',
    };
  }

  getReligiousFiqhs(rk?: ReligiousKnowledge | null): Knowledge[] {
    return rk?.fiqhs ?? rk?.fiqh ?? [];
  }

  formatKnowledgeBookMeta(book: Knowledge): string {
    return [book.teacherName, book.learningPlace].filter(Boolean).join(' · ');
  }

  formatCoranLevel(level?: string | null): string {
    if (!level) return '';
    const labels: Record<string, string> = {
      NONE: 'Aucun / Débutant',
      AMMAH: 'Juz Amma',
      TABAARAKA: 'Juz Tabaraka',
      MUDJADALA: 'Juz Al-Mujadila',
      YASIN: 'Sourate Yasin',
      FURQANA: 'Al-Furqan / Coran complet',
    };
    return labels[level] || level;
  }

  formatArabicProficiency(level?: string | null): string {
    if (!level) return '';
    const labels: Record<string, string> = {
      CANNOT_READ: 'Ne sait pas lire',
      READ_ONLY: 'Lit uniquement',
      READ_AND_UNDERSTAND: 'Lit et comprend',
    };
    return labels[level] || level;
  }

  private formatBirthdayForApi(birthday?: number[] | string): string {
    if (Array.isArray(birthday) && birthday.length >= 3) {
      const [y, mon, d] = birthday;
      return `${y}-${String(mon).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return typeof birthday === 'string' ? birthday : '';
  }

  private buildBaseUpdatePayload(
    current: MemberDataResponse,
    overrides: Record<string, unknown> = {}
  ): Record<string, unknown> {
    const birthdayStr = this.formatBirthdayForApi(current.personalInfo?.birthday);
    return {
      id: this.memberId,
      personalInfo: {
        firstname: current.personalInfo?.firstname || '',
        name: current.personalInfo?.name || '',
        nationality: current.personalInfo?.nationality || '',
        gender: current.personalInfo?.gender || '',
        birthday: birthdayStr || null,
        maritalStatus: current.personalInfo?.maritalStatus || null,
      },
      contactInfo: {
        numberPhone: current.contactInfo?.numberPhone || '',
        email: current.contactInfo?.email || '',
        personToCalls: current.contactInfo?.personToCalls || [],
      },
      addressInfo: {
        addressInDakar: current.addressInfo?.addressInDakar || '',
        addressToCampus: current.addressInfo?.addressToCampus || '',
        holidayAddress: current.addressInfo?.holidayAddress || '',
      },
      academicInfo: {
        institutionName: current.academicInfo?.institutionName || '',
        studiesDomain: current.academicInfo?.studiesDomain || '',
        studiesLevel: current.academicInfo?.studiesLevel || '',
      },
      membershipInfo: {
        legacyInstitution: current.membershipInfo?.legacyInstitution || '',
        bacSeries: current.membershipInfo?.bacSeries || '',
        bacMention: current.membershipInfo?.bacMention || '',
        yearOfBac: current.membershipInfo?.yearOfBac || '',
        aemudCourses: current.membershipInfo?.aemudCourses || '',
        otherCourses: current.membershipInfo?.otherCourses || '',
        participatedActivity: current.membershipInfo?.participatedActivity || '',
        politicOrganisation: current.membershipInfo?.politicOrganisation || '',
      },
      religiousKnowledge: {
        arabicProficiency: current.religiousKnowledge?.arabicProficiency || ArabicProficiency.CANNOT_READ,
        coranLevel: current.religiousKnowledge?.coranLevel || CORAN_LEVEL.NONE,
        aqida: current.religiousKnowledge?.aqida || [],
        fiqhs: current.religiousKnowledge?.fiqhs ?? current.religiousKnowledge?.fiqh ?? [],
      },
      alumniProfile: current.status === 'ALUMNI' ? (current.alumniProfile ?? null) : null,
      bourse: current.bourse?.id !== undefined && current.bourse?.id !== null ? String(current.bourse.id) : null,
      clubs: current.clubs?.map(c => c.id) ?? [],
      commissions: current.commissions?.map(c => c.id) ?? [],
      dynamicAttributes: current.dynamicAttributes || {},
      ...overrides,
    };
  }

  private persistMemberUpdate(
    payload: Record<string, unknown>,
    successMessage: string,
    onSuccessClose: () => void,
    onError?: (err: unknown) => void
  ): void {
    this.isUpdatingMember.set(true);
    this.memberHttpService.updateMember(payload).subscribe({
      next: res => {
        this.isUpdatingMember.set(false);
        if (res.data) {
          this.member.set(res.data);
        } else {
          this.loadData();
        }
        this.toast.success(successMessage);
        onSuccessClose();
      },
      error: (err: unknown) => {
        this.isUpdatingMember.set(false);
        if (onError) {
          onError(err);
        } else {
          this.toast.fromApiError(err, 'Erreur lors de la mise à jour du membre.');
        }
      },
    });
  }

  toggleDeleteModal(): void {
    this.isActionsDropdownOpen.set(false);
    this.isMobileActionsModalOpen.set(false);
    this.isDeleteModalOpen.update(v => !v);
  }

  toggleReregisterModal(phase?: PhaseModel): void {
    if (this.memberId) {
      this.router.navigate(['/members/reregister', this.memberId], {
        queryParams: phase?.id ? { phaseId: phase.id } : {},
      });
      return;
    }
    this.reregisterError.set(null);
    this.isSavingReregister.set(false);
    this.isReregisterModalOpen.update(v => !v);
  }

  openExportModal(): void {
    this.isActionsDropdownOpen.set(false);
    this.isMobileActionsModalOpen.set(false);
    if (!this.memberId) return;
    this.isExportModalOpen.set(true);
  }

  closeExportModal(): void {
    this.isExportModalOpen.set(false);
  }

  toggleActionsDropdown(event: Event): void {
    event.stopPropagation();
    if (this.isMobile()) {
      this.isActionsDropdownOpen.set(false);
      this.isMobileActionsModalOpen.set(true);
      return;
    }
    this.isActionsDropdownOpen.update(v => !v);
  }

  closeMobileActionsModal(): void {
    this.isMobileActionsModalOpen.set(false);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.isActionsDropdownOpen()) {
      this.isActionsDropdownOpen.set(false);
    }
  }

  handleSaveRegistration(formData: Record<string, unknown>): void {
    if (!this.memberId) return;
    this.reregisterError.set(null);
    this.isSavingReregister.set(true);
    const registrationPayload = { ...formData, memberId: this.memberId };
    this.memberHttpService.register(registrationPayload).subscribe({
      next: () => {
        this.isSavingReregister.set(false);
        this.isReregisterModalOpen.set(false);
        this.toast.success('Réinscription enregistrée avec succès.');
        this.loadData();
      },
      error: (err: unknown) => {
        this.isSavingReregister.set(false);
        const parsed = this.toast.fromApiError(err, 'Échec de la réinscription.');
        this.reregisterError.set(parsed.message);
      },
    });
  }

  onDeleteConfirmed(): void {
    if (!this.memberId) return;
    this.memberHttpService.deleteMember(this.memberId).subscribe({
      next: () => {
        this.toggleDeleteModal();
        this.toast.success('Membre supprimé avec succès.');
        this.router.navigate(['/members/list-members']);
      },
      error: (err: unknown) => {
        this.toggleDeleteModal();
        this.toast.fromApiError(err, 'Échec de la suppression du membre.');
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/members/list-members']);
  }

  loadData(): void {
    if (!this.memberId) return;
    this.isLoading.set(true);
    this.loadError.set(null);

    this.memberHttpService.getMemberById(this.memberId).subscribe({
      next: res => {
        const loaded = res.data;
        if (!loaded) {
          this.isLoading.set(false);
          this.loadError.set('Membre non trouvé.');
          this.toast.error('Membre non trouvé.');
          return;
        }
        this.member.set(loaded);
        this.isLoading.set(false);
        this.loadTimelineAndOverview();
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.loadError.set('Impossible de charger les informations du membre.');
        this.toast.fromApiError(err, 'Impossible de charger les informations du membre.');
      },
    });

    this.appStateService.mandats$
      .pipe(
        filter(mandats => mandats.length > 0),
        take(1)
      )
      .subscribe(mandats => {
        this.availableMandats.set(mandats);
      });

    this.appStateService.activeMandat$
      .pipe(
        filter((m): m is PeriodeMandatDto => m !== null),
        take(1)
      )
      .subscribe(activeMandat => {
        this.activeMandat.set(activeMandat);
      });
  }

  private loadTimelineAndOverview(): void {
    if (!this.memberId) return;
    this.isTimelineLoading.set(true);

    const timeline$ = this.memberHttpService.getMemberRegistrationTimeline(this.memberId).pipe(shareReplay(1));
    timeline$.pipe(take(1)).subscribe({
      next: timelineData => {
        this.timeline.set(timelineData);
        this.registrationOverview.set(this.buildRegistrationOverview(timelineData));
        this.isTimelineLoading.set(false);
      },
      error: () => {
        this.isTimelineLoading.set(false);
      },
    });
  }

  private buildRegistrationOverview(timeline: MandateTimelineItem[]): RegistrationOverview {
    let latest: RegistrationModel | null = null;
    let nextPhase: PhaseModel | null = null;

    for (const item of timeline) {
      for (const phaseItem of item.phases) {
        if (phaseItem.registration) {
          if (!latest || new Date(phaseItem.registration.dateInscription) > new Date(latest.dateInscription)) {
            latest = phaseItem.registration;
          }
        }
        if (!nextPhase && phaseItem.isRegistrable) {
          nextPhase = phaseItem.phase;
        }
      }
    }

    return {
      latestRegistration: latest,
      nextRegistrablePhase: nextPhase,
    };
  }

  openEditFullMemberModal(): void {
    const current = this.member();
    if (!current) return;
    forkJoin({
      schema: this.formSchemaService.getFormSchema(),
      referentials: this.formReferentialsService.getFormReferentials(),
    }).subscribe({
      next: ({ schema, referentials }) => {
        this.fullMemberSchema.set(this.formReferentialsService.applyReferentialsToSchema(schema, referentials));
        this.buildPrefilledValues(current);
        this.isEditFullMemberModalOpen.set(true);
      },
      error: (err: unknown) => {
        this.toast.fromApiError(err, 'Impossible de charger le schéma et les référentiels du formulaire.');
      },
    });
  }

  closeEditFullMemberModal(): void {
    this.isEditFullMemberModalOpen.set(false);
  }

  private normalizeGenderForForm(gender?: string): string {
    if (!gender) return '';
    const g = gender.trim().toUpperCase();
    if (g === 'MALE' || g === 'HOMME' || g === 'M') return 'HOMME';
    if (g === 'FEMALE' || g === 'FEMME' || g === 'F') return 'FEMME';
    return gender;
  }

  private buildPrefilledValues(m: MemberDataResponse): void {
    const birthdayStr = this.formatBirthdayForApi(m.personalInfo?.birthday);

    this.prefilledMemberValues.set({
      firstname: m.personalInfo?.firstname || '',
      name: m.personalInfo?.name || '',
      nationality: m.personalInfo?.nationality || 'Sénégalaise',
      gender: this.normalizeGenderForForm(m.personalInfo?.gender),
      birthday: birthdayStr,
      maritalStatus: m.personalInfo?.maritalStatus || 'SINGLE',
      email: m.contactInfo?.email || '',
      numberPhone: m.contactInfo?.numberPhone || '',
      addressInDakar: m.addressInfo?.addressInDakar || '',
      addressToCampus: m.addressInfo?.addressToCampus || '',
      holidayAddress: (m.addressInfo as { holidayAddress?: string } | undefined)?.holidayAddress || '',
      isStudent: m.status !== 'ALUMNI',
      institutionName: m.academicInfo?.institutionName || '',
      studiesDomain: m.academicInfo?.studiesDomain || '',
      studiesLevel: m.academicInfo?.studiesLevel || '',
      bourseId: m.bourse?.id || '',
      clubIds: m.clubs?.map(c => c.id) || [],
      commissionIds: m.commissions?.map(c => c.id) || [],
      bacSeries: m.membershipInfo?.bacSeries || '',
      bacMention: m.membershipInfo?.bacMention || '',
      yearOfBac: m.membershipInfo?.yearOfBac || '',
      legacyInstitution: m.membershipInfo?.legacyInstitution || '',
      arabicProficiency: m.religiousKnowledge?.arabicProficiency || 'CANNOT_READ',
      coranLevel: m.religiousKnowledge?.coranLevel || 'NONE',
      currentProfession: m.alumniProfile?.currentProfession || '',
      companyOrInstitution: m.alumniProfile?.companyOrInstitution || '',
      industrySector: m.alumniProfile?.industrySector || '',
      promotionYear: m.alumniProfile?.promotionYear || '',
      lastDegreeObtained: m.alumniProfile?.lastDegreeObtained || '',
      residenceCity: m.alumniProfile?.residenceCity || '',
      residenceCountry: m.alumniProfile?.residenceCountry || '',
      supportTypes: m.alumniProfile?.supportTypes || [],
      ...(m.dynamicAttributes || {}),
    });
  }

  formatSupportType(type: string): string {
    const map: Record<string, string> = {
      FINANCIAL_DONATION: 'Soutien & Don Financier',
      ACADEMIC_MENTORING: 'Mentorat Académique',
      JOB_INTERNSHIP_SHARING: "Offres d'Emploi & Stages",
      CONFERENCE_SPEAKER: 'Animation de Conférences / Formations',
      EVENT_PARTICIPATION: 'Participation aux Événements',
    };
    return map[type] || type;
  }

  handleFullMemberSave(formData: Record<string, unknown>): void {
    const current = this.member();
    if (!this.memberId || !current) return;
    this.isUpdatingMember.set(true);

    const isAlumni = !formData['isStudent'] || current.status === 'ALUMNI';

    const updatePayload = {
      id: this.memberId,
      personalInfo: {
        firstname: formData['firstname'],
        name: formData['name'],
        nationality: formData['nationality'],
        gender: formData['gender'],
        birthday: formData['birthday'],
        maritalStatus: formData['maritalStatus'],
      },
      contactInfo: {
        email: formData['email'],
        numberPhone: formData['numberPhone'],
        personToCalls: current.contactInfo?.personToCalls || [],
      },
      addressInfo: {
        addressInDakar: formData['addressInDakar'],
        addressToCampus: formData['addressToCampus'],
        holidayAddress: formData['holidayAddress'],
      },
      academicInfo: {
        institutionName: formData['institutionName'],
        studiesDomain: formData['studiesDomain'],
        studiesLevel: formData['studiesLevel'],
      },
      membershipInfo: {
        legacyInstitution: formData['legacyInstitution'],
        bacSeries: formData['bacSeries'],
        bacMention: formData['bacMention'],
        yearOfBac: formData['yearOfBac'],
        aemudCourses: formData['aemudCourses'],
        otherCourses: formData['otherCourses'],
        participatedActivity: formData['participatedActivity'],
        politicOrganisation: formData['politicOrganisation'],
      },
      religiousKnowledge: {
        arabicProficiency: formData['arabicProficiency'],
        coranLevel: formData['coranLevel'],
        aqida: current.religiousKnowledge?.aqida || [],
        fiqhs: current.religiousKnowledge?.fiqhs ?? current.religiousKnowledge?.fiqh ?? [],
      },
      alumniProfile: isAlumni
        ? {
            currentProfession: formData['currentProfession'] || current.alumniProfile?.currentProfession,
            companyOrInstitution: formData['companyOrInstitution'] || current.alumniProfile?.companyOrInstitution,
            industrySector: formData['industrySector'] || current.alumniProfile?.industrySector,
            promotionYear: formData['promotionYear'] || current.alumniProfile?.promotionYear,
            lastDegreeObtained: formData['lastDegreeObtained'] || current.alumniProfile?.lastDegreeObtained,
            residenceCity: formData['residenceCity'] || current.alumniProfile?.residenceCity,
            residenceCountry: formData['residenceCountry'] || current.alumniProfile?.residenceCountry,
            supportTypes: formData['supportTypes'] || current.alumniProfile?.supportTypes || [],
          }
        : null,
      bourse: formData['bourseId'] ?? current.bourse?.id,
      clubs: formData['clubIds'] ?? current.clubs?.map(c => c.id) ?? [],
      commissions: formData['commissionIds'] ?? current.commissions?.map(c => c.id) ?? [],
      dynamicAttributes: formData['dynamicAttributes'] || {},
    };

    this.persistMemberUpdate(
      updatePayload,
      'Fiche membre mise à jour avec succès.',
      () => this.closeEditFullMemberModal(),
      (err: unknown) => {
        if (this.editFullMemberForm) {
          this.editFullMemberForm.applyServerErrors(err);
        } else {
          this.toast.fromApiError(err, 'Erreur lors de la mise à jour du membre.');
        }
      }
    );
  }

  hasDynamicAttributes(member: MemberDataResponse): boolean {
    return !!member.dynamicAttributes && Object.keys(member.dynamicAttributes).length > 0;
  }

  getDynamicAttributeEntries(member: MemberDataResponse): { key: string; value: string }[] {
    if (!member.dynamicAttributes) return [];
    return Object.entries(member.dynamicAttributes).map(([key, value]) => ({
      key,
      value:
        typeof value === 'boolean'
          ? value
            ? 'Oui'
            : 'Non'
          : Array.isArray(value)
            ? value.join(', ')
            : String(value ?? ''),
    }));
  }

  openPayFeeModal(registration: RegistrationModel): void {
    this.selectedRegistrationForFee.set(registration);
    this.feeAmount.set(
      registration.registrationType === 'INITIAL' ? this.initialRegistrationFee : this.reregistrationFee
    );
    this.feeAmountError.set(null);
    this.feePaymentMethod.set('CASH');
    this.feeNotes.set('');
    this.isPayFeeModalOpen.set(true);
  }

  closePayFeeModal(): void {
    this.isPayFeeModalOpen.set(false);
    this.selectedRegistrationForFee.set(null);
    this.feeAmountError.set(null);
  }

  onFeeAmountChange(val: number | string | null): void {
    const parsed = val === '' || val === null ? 0 : Number(val);
    this.feeAmount.set(parsed);
    if (Number.isFinite(parsed) && parsed > 0) {
      this.feeAmountError.set(null);
    }
  }

  submitPayFee(): void {
    const reg = this.selectedRegistrationForFee();
    if (!reg) return;

    const amount = this.feeAmount();
    if (!Number.isFinite(amount) || amount <= 0) {
      const msg = 'Le montant des frais doit être supérieur à 0 FCFA.';
      this.feeAmountError.set(msg);
      this.toast.validationWarning(msg);
      return;
    }

    this.feeAmountError.set(null);
    this.isSubmittingFee.set(true);
    const payload = {
      amount,
      paymentMethod: this.feePaymentMethod(),
      notes: this.feeNotes(),
    };

    this.memberHttpService.payRegistrationFee(reg.id, payload).subscribe({
      next: res => {
        this.isSubmittingFee.set(false);
        this.toast.success("Frais d'adhésion enregistrés avec succès !");
        this.closePayFeeModal();
        if (res.data) {
          this.openReceiptModal(res.data);
        }
        this.loadData();
      },
      error: (err: unknown) => {
        this.isSubmittingFee.set(false);
        this.toast.fromApiError(err, "Erreur lors de l'enregistrement du paiement.");
      },
    });
  }

  openChangeStatusModal(): void {
    this.isActionsDropdownOpen.set(false);
    this.isMobileActionsModalOpen.set(false);
    const current = this.member();
    if (current?.status) {
      this.selectedNewStatus.set(current.status);
    }
    this.isChangeStatusModalOpen.set(true);
  }

  closeChangeStatusModal(): void {
    this.isChangeStatusModalOpen.set(false);
  }

  confirmChangeStatus(): void {
    if (!this.memberId) return;
    this.isUpdatingStatus.set(true);

    this.memberHttpService.updateMemberStatus(this.memberId, this.selectedNewStatus()).subscribe({
      next: () => {
        this.isUpdatingStatus.set(false);
        this.toast.success(`Statut du membre mis à jour : ${this.selectedNewStatus()}`);
        this.closeChangeStatusModal();
        this.loadData();
      },
      error: (err: unknown) => {
        this.isUpdatingStatus.set(false);
        this.toast.fromApiError(err, 'Échec de la mise à jour du statut.');
      },
    });
  }

  copyMatricule(num?: string): void {
    if (!num) return;
    navigator.clipboard
      .writeText(num)
      .then(() => this.toast.success(`Matricule copié : ${num}`))
      .catch(() => this.toast.info(`Matricule : ${num}`));
  }

  openReceiptModal(registration: RegistrationModel): void {
    this.receiptRegistration.set(registration);
    this.isReceiptModalOpen.set(true);
  }

  closeReceiptModal(): void {
    this.isReceiptModalOpen.set(false);
    this.receiptRegistration.set(null);
  }

  printReceipt(): void {
    window.print();
  }

  formatDateString(val: unknown): string {
    if (!val) return '—';
    const d = new Date(String(val));
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  formatBirthday(birthday: unknown): string {
    if (!birthday) return '—';
    let d: Date;
    if (Array.isArray(birthday) && birthday.length >= 3) {
      d = new Date(birthday[0], birthday[1] - 1, birthday[2]);
    } else {
      d = new Date(String(birthday));
    }
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  getPhaseStatusBadge(status: string): { label: string; variant: UiBadgeVariant } {
    switch (status) {
      case 'REGISTERED':
        return { label: 'Inscrit', variant: 'success' };
      case 'REGISTRATION_REQUIRED':
        return { label: 'Régularisation requise', variant: 'warning' };
      case 'BLOCKED_BY_MISSED_MANDATE':
        return { label: 'Bloqué', variant: 'neutral' };
      case 'REGISTRATION_OPEN':
        return { label: 'Inscriptions ouvertes', variant: 'brand' };
      case 'MISSED_OPEN':
        return { label: 'Action requise', variant: 'warning' };
      case 'MISSED_CLOSED':
        return { label: 'Manqué', variant: 'neutral' };
      case 'PENDING':
      default:
        return { label: 'À venir', variant: 'info' };
    }
  }
}
