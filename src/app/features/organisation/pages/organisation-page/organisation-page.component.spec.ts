import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router';
import {of} from 'rxjs';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {ClubService} from '../../services/club.service';
import {CommissionService} from '../../services/commission.service';
import {OrganisationPageComponent} from './organisation-page.component';

describe('OrganisationPageComponent modals & viewChild', () => {
  let clubSpy: jasmine.SpyObj<ClubService>;
  let commissionSpy: jasmine.SpyObj<CommissionService>;

  beforeEach(async () => {
    clubSpy = jasmine.createSpyObj<ClubService>('ClubService', ['getAllClubs', 'createClub']);
    clubSpy.getAllClubs.and.returnValue(of([]));
    clubSpy.createClub.and.returnValue(of({ id: 'c-1', name: 'Club Info', members: [] }));

    commissionSpy = jasmine.createSpyObj<CommissionService>('CommissionService', [
      'getAllCommissions',
      'createCommission',
    ]);
    commissionSpy.getAllCommissions.and.returnValue(of([]));
    commissionSpy.createCommission.and.returnValue(
      of({ id: 'com-1', name: 'Sociale', members: [], section: 'MASCULINE', accessMode: 'OPEN' })
    );

    await TestBed.configureTestingModule({
      imports: [OrganisationPageComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap({}) },
          },
        },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
        { provide: ClubService, useValue: clubSpy },
        { provide: CommissionService, useValue: commissionSpy },
        {
          provide: ToastService,
          useValue: jasmine.createSpyObj<ToastService>('ToastService', [
            'success',
            'info',
            'warning',
            'error',
            'validationWarning',
            'fromApiError',
          ]),
        },
        {
          provide: SessionService,
          useValue: {
            canManageClubs: () => true,
            canManageCommissions: () => true,
            hasPermission: () => true,
            isGlobalScope: () => true,
            getRestrictedSection: () => null,
          },
        },
      ],
    }).compileComponents();
  });

  it('opens club modal from header CTA and submits createClub', () => {
    const fixture: ComponentFixture<OrganisationPageComponent> = TestBed.createComponent(
      OrganisationPageComponent
    );
    fixture.detectChanges();

    const addBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Ajouter un club'));
    expect(addBtn).toBeTruthy();
    addBtn!.click();
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();

    const nameInput = dialog.querySelector('#clubNameInput') as HTMLInputElement;
    nameInput.value = 'Club Info';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const saveBtn = Array.from(
      dialog.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Enregistrer'));
    expect(saveBtn).toBeTruthy();
    saveBtn!.click();
    fixture.detectChanges();

    expect(clubSpy.createClub).toHaveBeenCalledWith({ name: 'Club Info' });
  });

  it('switches to commissions tab, opens commission modal from header CTA and submits createCommission', () => {
    const fixture: ComponentFixture<OrganisationPageComponent> = TestBed.createComponent(
      OrganisationPageComponent
    );
    fixture.detectChanges();

    const commTab = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>
    ).find((t) => t.textContent?.includes('Commissions'));
    expect(commTab).toBeTruthy();
    commTab!.click();
    fixture.detectChanges();

    const addBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Ajouter une commission'));
    expect(addBtn).toBeTruthy();
    addBtn!.click();
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();

    const nameInput = dialog.querySelector('#commissionNameInput') as HTMLInputElement;
    nameInput.value = 'Commission Sociale';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const saveBtn = Array.from(
      dialog.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Enregistrer'));
    expect(saveBtn).toBeTruthy();
    saveBtn!.click();
    fixture.detectChanges();

    expect(commissionSpy.createCommission).toHaveBeenCalledWith({
      name: 'Commission Sociale',
      section: 'MASCULINE',
      accessMode: 'OPEN',
    });
  });
});
