import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {of} from 'rxjs';
import {MemberDataResponse} from '../../../../core/models/member-data.model';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {PeriodeMandatHttpService} from '../../../configuration/periode-mandat/services/periode-mandat-http.service';
import {PhaseHttpService} from '../../../configuration/periode-mandat/services/phase-http.service';
import {BourseService} from '../../../configuration/services/bourse.service';
import {ClubService} from '../../../organisation/services/club.service';
import {CommissionService} from '../../../organisation/services/commission.service';
import {MemberHttpService} from '../../services/member.http.service';
import {MemberListComponent} from './member-list.component';

describe('MemberListComponent mobile experience', () => {
  let fixture: ComponentFixture<MemberListComponent>;
  let router: Router;

  const mockMember = {
    id: 'm-1',
    memberNumber: 'AEMUD-2026-001',
    status: 'ACTIVE',
    personalInfo: {
      firstname: 'Moussa',
      name: 'Diop',
      sex: 'M',
    },
    contactInfo: {
      email: 'moussa.diop@example.com',
      numberPhone: '771234567',
    },
    registrations: [],
    clubs: [],
    commissions: [],
  } as unknown as MemberDataResponse;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MemberListComponent],
      providers: [
        provideRouter([]),
        {
          provide: MemberHttpService,
          useValue: {
            searchMember: () =>
              of({ items: [mockMember], page: 1, records: 1, pages: 1 }),
            getSegmentsSummary: () =>
              of({
                allCount: 1,
                notRegisteredCount: 1,
                registeredCount: 0,
                unpaidRegistrationsCount: 0,
                alumniCount: 0,
                inactiveCount: 0,
              }),
            deleteMember: () => of({}),
          },
        },
        {
          provide: AppStateService,
          useValue: {
            restrictedSection: signal(null),
            activeMandat$: of(null),
            loadInitialMandat: () => of([]),
            getActiveMandatValue: () => null,
            setHeaderPageContext: jasmine.createSpy('setHeaderPageContext'),
            clearHeaderPageContext: jasmine.createSpy('clearHeaderPageContext'),
          },
        },
        {
          provide: SessionService,
          useValue: {
            isGlobalScope: () => true,
            getSectionLabel: () => 'Global',
            getRestrictedSection: () => null,
            canCreateMember: () => true,
            canExportMembers: () => true,
            hasPermission: () => true,
          },
        },
        {
          provide: ToastService,
          useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error']),
        },
        { provide: ClubService, useValue: { getAllClubs: () => of([]) } },
        { provide: CommissionService, useValue: { getAllCommissions: () => of([]) } },
        { provide: BourseService, useValue: { getAllBourses: () => of([]) } },
        { provide: PhaseHttpService, useValue: { getMandatPhases: () => of([]) } },
        {
          provide: PeriodeMandatHttpService,
          useValue: { getAllPeriodeMandats: () => of({ data: [] }) },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);

    fixture = TestBed.createComponent(MemberListComponent);
    fixture.detectChanges();
    TestBed.flushEffects();
  });

  it('opens a mobile Bottom Sheet with Réinscrire / Inscrire for NOT_REGISTERED members', () => {
    fixture.componentInstance.onSegmentChange('NOT_REGISTERED');
    fixture.detectChanges();
    TestBed.flushEffects();

    const menuBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Menu options"]'
    ) as HTMLButtonElement | null;
    expect(menuBtn).toBeTruthy();
    menuBtn!.click();
    fixture.detectChanges();
    TestBed.flushEffects();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement | null;
    expect(dialog).toBeTruthy();
    expect(dialog!.textContent).toContain('Réinscrire / Inscrire');

    const reregisterBtn = Array.from(dialog!.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Réinscrire / Inscrire')
    ) as HTMLButtonElement;
    reregisterBtn.click();
    expect(router.navigate).toHaveBeenCalledWith(['/members/reregister', 'm-1']);
  });

  it('renders quick Réinscrire button on NOT_REGISTERED mobile cards', () => {
    fixture.componentInstance.onSegmentChange('NOT_REGISTERED');
    fixture.detectChanges();
    TestBed.flushEffects();

    const quickBtns = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    const quickReregister = quickBtns.find(
      b => b.textContent?.trim() === 'Réinscrire' && !b.getAttribute('title')
    );
    expect(quickReregister).toBeTruthy();
  });

  it('toggles member card checkbox without navigating to member details', () => {
    const checkboxBtn = fixture.nativeElement.querySelector(
      'button[role="checkbox"][aria-label*="Moussa"]'
    ) as HTMLButtonElement | null;
    expect(checkboxBtn).toBeTruthy();
    expect(checkboxBtn!.getAttribute('aria-checked')).toBe('false');

    checkboxBtn!.click();
    fixture.detectChanges();
    expect(checkboxBtn!.getAttribute('aria-checked')).toBe('true');
    expect(router.navigate).not.toHaveBeenCalledWith(['/members/details', 'm-1']);
  });
});
