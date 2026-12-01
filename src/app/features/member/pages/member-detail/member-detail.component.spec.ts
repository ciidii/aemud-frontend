import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router';
import {of, throwError} from 'rxjs';
import {BourseModel} from '../../../../core/models/bourse.model';
import {
  ArabicProficiency,
  CORAN_LEVEL,
  MaritalStatus,
  MemberDataResponse,
  PersonalInfo,
} from '../../../../core/models/member-data.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {SystemSettingsService} from '../../../configuration/services/system-settings.service';
import {MemberHttpService} from '../../services/member.http.service';
import {MemberDetailComponent} from './member-detail.component';

function buildMockMember(overrides: Partial<MemberDataResponse> = {}): MemberDataResponse {
  return {
    id: 'mem-1',
    section: 'MASCULINE',
    memberNumber: 'AEMUD-2026-00001',
    status: 'ACTIVE',
    personalInfo: {
      firstname: 'Moussa',
      name: 'Diop',
      nationality: 'Sénégalaise',
      gender: 'HOMME',
      birthday: [2002, 5, 14],
      maritalStatus: MaritalStatus.SINGLE,
    },
    contactInfo: {
      numberPhone: '+221771234567',
      email: 'moussa.diop@aemud.sn',
      personToCalls: [
        {
          firstname: 'Fatou',
          lastname: 'Diop',
          requiredNumberPhone: '771112233',
          optionalNumberPhone: '',
          relationship: 'Mère',
        },
      ],
    },
    addressInfo: {
      addressInDakar: 'Medina Rue 10',
      addressToCampus: 'Pavillon A Ch 12',
      holidayAddress: 'Saint-Louis',
    },
    academicInfo: {
      institutionName: 'ESP Dakar',
      studiesDomain: 'Informatique',
      studiesLevel: 'Master 1',
    },
    membershipInfo: {
      legacyInstitution: 'Lycée Charles de Gaulle',
      bacSeries: 'S2',
      bacMention: 'Bien',
      yearOfBac: '2021',
      aemudCourses: '',
      otherCourses: '',
      participatedActivity: '',
      politicOrganisation: '',
    },
    bourse: { id: 'b-1' as unknown as number, libelle: 'Bourse Sociale', montant: 30000 },
    clubs: [{ id: 'club-1', name: 'Club Coran', members: [] }],
    commissions: [{ id: 'com-1', name: 'Commission Pédagogique', members: [] }],
    registrationOverview: {
      hasRegisteredInCurrentPhase: false,
      currentMandateName: '',
      currentPhaseName: '',
      currentPhaseStatus: 'PENDING',
    } as unknown as MemberDataResponse['registrationOverview'],
    religiousKnowledge: {
      arabicProficiency: ArabicProficiency.READ_ONLY,
      coranLevel: CORAN_LEVEL.AMMAH,
      aqida: [{ acquired: true, bookName: 'Aqida 1', teacherName: 'Imam A', learningPlace: 'UCAD' }],
      fiqhs: [{ acquired: true, bookName: 'Akhdari', teacherName: 'Oustaz B', learningPlace: 'Mosquée' }],
    },
    ...overrides,
  };
}

describe('MemberDetailComponent section modals persistence', () => {
  let component: MemberDetailComponent;
  let fixture: ComponentFixture<MemberDetailComponent>;
  let memberHttpSpy: jasmine.SpyObj<MemberHttpService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    const initialMember = buildMockMember();

    memberHttpSpy = jasmine.createSpyObj<MemberHttpService>('MemberHttpService', [
      'getMemberById',
      'updateMember',
      'getMemberRegistrationTimeline',
      'deleteMember',
      'register',
      'payRegistrationFee',
      'updateMemberStatus',
    ]);
    memberHttpSpy.getMemberById.and.returnValue(of({ status: 'OK', result: 'SUCCESS', error: null, data: initialMember }));
    memberHttpSpy.getMemberRegistrationTimeline.and.returnValue(of([]));
    memberHttpSpy.updateMember.and.returnValue(of({ status: 'OK', result: 'SUCCESS', error: null, data: initialMember }));

    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', [
      'success',
      'error',
      'info',
      'warning',
      'validationWarning',
      'fromApiError',
    ]);
    toastSpy.fromApiError.and.returnValue({ message: 'Erreur API' } as ReturnType<ToastService['fromApiError']>);

    const systemSettingsSpy = jasmine.createSpyObj<SystemSettingsService>('SystemSettingsService', ['getAllSettings']);
    systemSettingsSpy.getAllSettings.and.returnValue(of([]));

    const routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [MemberDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'mem-1' }) } } },
        { provide: Router, useValue: routerSpy },
        { provide: MemberHttpService, useValue: memberHttpSpy },
        { provide: SystemSettingsService, useValue: systemSettingsSpy },
        { provide: AppStateService, useValue: { mandats$: of([]), activeMandat$: of(null) } },
        {
          provide: SessionService,
          useValue: {
            canUpdateMember: () => true,
            canDeleteMember: () => true,
            canExportMembers: () => true,
            hasPermission: () => true,
            canPayRegistrationFee: () => true,
            getRestrictedSection: () => null,
          },
        },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MemberDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('persists personal info via PUT /members while preserving other sections and closing modal only on success', () => {
    component.openEditPersonalInfoModal();
    expect(component.isEditPersonalInfoModalOpen()).toBeTrue();

    const updatedPersonal: PersonalInfo = {
      firstname: 'Ibrahima',
      name: 'Diop',
      nationality: 'Sénégalaise',
      gender: 'MALE',
      birthday: '2001-03-22' as unknown as number[],
      maritalStatus: MaritalStatus.MARRIED,
    };

    const returnedMember = buildMockMember({ personalInfo: updatedPersonal });
    memberHttpSpy.updateMember.and.returnValue(of({ status: 'OK', result: 'SUCCESS', error: null, data: returnedMember }));

    component.handleSavePersonalInfo(updatedPersonal);

    expect(memberHttpSpy.updateMember).toHaveBeenCalledTimes(1);
    const payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    expect(payload['id']).toBe('mem-1');
    expect((payload['personalInfo'] as Record<string, unknown>)['birthday']).toBe('2001-03-22');
    expect(payload['bourse']).toBe('b-1');
    expect(payload['clubs']).toEqual(['club-1']);
    expect(payload['commissions']).toEqual(['com-1']);
    expect((payload['religiousKnowledge'] as { fiqhs: unknown[] }).fiqhs.length).toBe(1);

    expect(component.isUpdatingMember()).toBeFalse();
    expect(component.isEditPersonalInfoModalOpen()).toBeFalse();
    expect(component.member()?.personalInfo.firstname).toBe('Ibrahima');
    expect(toastSpy.success).toHaveBeenCalled();
  });

  it('keeps modal open and clears isUpdatingMember when PUT /members fails', () => {
    memberHttpSpy.updateMember.and.returnValue(throwError(() => new Error('400')));

    component.openEditAddressInfoModal();
    component.handleSaveAddressInfo({
      addressInDakar: 'Plateau',
      addressToCampus: 'Pavillon B',
      holidayAddress: 'Thiès',
    });

    expect(component.isUpdatingMember()).toBeFalse();
    expect(component.isEditAddressInfoModalOpen()).toBeTrue();
    expect(toastSpy.fromApiError).toHaveBeenCalled();
  });

  it('normalizes phone numbers to E.164 and updates both contactInfo and addressInfo from contact modal', () => {
    component.openEditContactInfoModal();
    component.handleSaveContactInfo({
      numberPhone: '77 987 65 43',
      email: 'new@aemud.sn',
      addressInDakar: 'Sacré-Coeur',
      addressOnCampus: 'Pavillon C',
      personToCalls: [
        {
          firstname: 'Ali',
          lastname: 'Diop',
          requiredNumberPhone: '761234567',
          optionalNumberPhone: '',
          relationship: 'Frère',
        },
      ],
    });

    const payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    const contact = payload['contactInfo'] as {
      numberPhone: string;
      personToCalls: { requiredNumberPhone: string }[];
    };
    const address = payload['addressInfo'] as {
      addressInDakar: string;
      addressToCampus: string;
      holidayAddress: string;
    };

    expect(contact.numberPhone).toBe('+221779876543');
    expect(contact.personToCalls[0].requiredNumberPhone).toBe('+221761234567');
    expect(address.addressInDakar).toBe('Sacré-Coeur');
    expect(address.addressToCampus).toBe('Pavillon C');
    expect(address.holidayAddress).toBe('Saint-Louis');
    expect(component.isEditContactInfoModalOpen()).toBeFalse();
  });

  it('maps academic+membership, engagements, bourseId, and religiousKnowledge fiqhs accurately', () => {
    component.openEditAcademicInfoModal();
    component.handleSaveAcademicInfo({
      institutionName: 'UCAD FST',
      studiesDomain: 'Mathématiques',
      studiesLevel: 'Licence 3',
      legacyInstitution: 'Lycée Lamine Guèye',
      bacSeries: 'S1',
      bacMention: 'Très Bien',
      yearOfBac: '2023',
      aemudCourses: '',
      otherCourses: '',
      participatedActivity: '',
      politicOrganisation: '',
    });

    let payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    expect(payload['academicInfo']).toEqual({
      institutionName: 'UCAD FST',
      studiesDomain: 'Mathématiques',
      studiesLevel: 'Licence 3',
    });
    expect((payload['membershipInfo'] as Record<string, unknown>)['bacSeries']).toBe('S1');
    expect(component.isEditAcademicInfoModalOpen()).toBeFalse();

    component.openEditEngagementsModal();
    component.handleSaveEngagements({ clubIds: ['c-2'], commissionIds: ['com-2', 'com-3'] });
    payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    expect(payload['clubs']).toEqual(['c-2']);
    expect(payload['commissions']).toEqual(['com-2', 'com-3']);
    expect(component.isEditEngagementsModalOpen()).toBeFalse();

    component.openEditBourseInfoModal();
    component.handleSaveBourseInfo({ id: 'b-9' as unknown as number, libelle: 'Excellence', montant: 60000 } as BourseModel);
    payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    expect(payload['bourse']).toBe('b-9');
    expect(component.isEditBourseInfoModalOpen()).toBeFalse();

    component.openEditReligiousKnowledgeModal();
    component.handleSaveReligiousKnowledge({
      arabicProficiency: ArabicProficiency.READ_AND_UNDERSTAND,
      coranLevel: CORAN_LEVEL.YASIN,
      aqida: [],
      fiqhs: [{ acquired: true, bookName: 'Risala', teacherName: 'Imam C', learningPlace: 'UCAD' }],
    });
    payload = memberHttpSpy.updateMember.calls.mostRecent().args[0] as Record<string, unknown>;
    expect(payload['religiousKnowledge']).toEqual({
      arabicProficiency: ArabicProficiency.READ_AND_UNDERSTAND,
      coranLevel: CORAN_LEVEL.YASIN,
      aqida: [],
      fiqhs: [{ acquired: true, bookName: 'Risala', teacherName: 'Imam C', learningPlace: 'UCAD' }],
    });
    expect(component.isEditReligiousKnowledgeModalOpen()).toBeFalse();
  });

  it('formats Coran and Arabic enum labels and reads fiqhs safely', () => {
    expect(component.formatCoranLevel('AMMAH')).toBe('Juz Amma');
    expect(component.formatArabicProficiency('READ_AND_UNDERSTAND')).toBe('Lit et comprend');
    expect(component.getReligiousFiqhs(buildMockMember().religiousKnowledge).length).toBe(1);
  });
});
