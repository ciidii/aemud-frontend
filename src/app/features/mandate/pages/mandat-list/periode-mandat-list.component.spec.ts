import {registerLocaleData} from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {of} from 'rxjs';
import {AppStateService} from '../../../../core/services/app-state.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {MandateModel} from '../../models/mandate.model';
import {MandateHttpService} from '../../services/mandate-http.service';
import {PeriodeMandatListComponent} from './periode-mandat-list.component';

registerLocaleData(localeFr);

describe('PeriodeMandatListComponent', () => {
  let mandateHttpSpy: jasmine.SpyObj<MandateHttpService>;

  const mockMandats: MandateModel[] = [
    {
      id: 'm-active',
      nom: 'Mandat 2026-2027',
      slogan: 'Excellence et Solidarité',
      dateDebut: [2026, 1, 1],
      dateFin: [2026, 12, 31],
      estActif: true,
      status: 'ACTIVE',
      phases: [
        {
          id: 'p-1',
          nom: 'Phase 1 · Rentrée',
          dateDebut: [2026, 1, 1],
          dateFin: [2026, 6, 30],
          status: 'CURRENT',
        },
        {
          id: 'p-2',
          nom: 'Phase 2 · Clôture',
          dateDebut: [2026, 7, 1],
          dateFin: [2026, 12, 31],
          status: 'FUTURE',
        },
      ],
    },
    {
      id: 'm-draft',
      nom: 'Mandat 2027-2028',
      slogan: 'Cap sur l’avenir',
      dateDebut: [2027, 1, 1],
      dateFin: [2027, 12, 31],
      estActif: false,
      status: 'DRAFT',
      phases: [
        {
          id: 'p-3',
          nom: 'Phase cachée dans la card',
          dateDebut: [2027, 1, 1],
          dateFin: [2027, 6, 30],
          status: 'PLANNED',
        },
      ],
    },
  ];

  beforeEach(async () => {
    mandateHttpSpy = jasmine.createSpyObj<MandateHttpService>('MandateHttpService', [
      'getAllMandates',
      'activateMandate',
      'deleteMandate',
    ]);
    mandateHttpSpy.getAllMandates.and.returnValue(
      of({ status: 'OK', result: 'SUCCESS', error: null, data: mockMandats })
    );

    await TestBed.configureTestingModule({
      imports: [PeriodeMandatListComponent],
      providers: [
        { provide: MandateHttpService, useValue: mandateHttpSpy },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
        {
          provide: ToastService,
          useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error', 'fromApiError']),
        },
        {
          provide: AppStateService,
          useValue: jasmine.createSpyObj<AppStateService>('AppStateService', ['setSelectedMandat']),
        },
        {
          provide: SessionService,
          useValue: {
            isGlobalScope: () => true,
            canManageMandates: () => true,
          },
        },
      ],
    }).compileComponents();
  });

  it('removes border-l-4 on hero, displays phase count + active phase in hero, and shows only phase count on grid cards', () => {
    const fixture: ComponentFixture<PeriodeMandatListComponent> = TestBed.createComponent(
      PeriodeMandatListComponent
    );
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.border-l-4')).toBeNull();

    const heroSection = host.querySelector('section[aria-label="Mandat actif en cours"]') as HTMLElement;
    expect(heroSection).toBeTruthy();
    expect(heroSection.textContent).toContain('2 phases');
    expect(heroSection.textContent).toContain('Phase active : Phase 1 · Rentrée');
    expect(heroSection.textContent).not.toContain('Phase 2 · Clôture');
    expect(heroSection.textContent).toContain('Piloter le mandat');
    expect(heroSection.textContent).toContain('Modifier');

    const text = host.textContent ?? '';
    expect(text).toContain('Mandat 2027-2028');
    expect(text).toContain('1 phase');
    expect(text).not.toContain('Phase cachée dans la card');
  });
});
