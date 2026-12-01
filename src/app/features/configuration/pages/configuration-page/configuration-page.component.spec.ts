import {signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, convertToParamMap, Router} from '@angular/router';
import {of} from 'rxjs';
import {FormSchemaService} from '../../../../core/services/form-schema.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {BourseService} from '../../services/bourse.service';
import {EmailSettingsService} from '../../services/email-settings.service';
import {SystemSettingsService} from '../../services/system-settings.service';
import {ConfigurationPageComponent} from './configuration-page.component';

describe('ConfigurationPageComponent RBAC & IA', () => {
  let bourseSpy: jasmine.SpyObj<BourseService>;
  let settingsSpy: jasmine.SpyObj<SystemSettingsService>;
  let emailSpy: jasmine.SpyObj<EmailSettingsService>;
  let schemaSpy: jasmine.SpyObj<FormSchemaService>;

  function configure(grantedPermissions: string[], initialTab: string | null = null) {
    bourseSpy = jasmine.createSpyObj<BourseService>('BourseService', ['getAllBourses', 'createBourse']);
    bourseSpy.getAllBourses.and.returnValue(of([]));
    bourseSpy.createBourse.and.returnValue(of({ id: 10, libelle: 'Excellence', montant: 50000 }));

    settingsSpy = jasmine.createSpyObj<SystemSettingsService>('SystemSettingsService', ['getAllSettings']);
    settingsSpy.getAllSettings.and.returnValue(of([]));

    emailSpy = jasmine.createSpyObj<EmailSettingsService>('EmailSettingsService', ['getEmailStatus']);
    emailSpy.getEmailStatus.and.returnValue(of());

    schemaSpy = jasmine.createSpyObj<FormSchemaService>('FormSchemaService', ['getFormSchema']);
    schemaSpy.getFormSchema.and.returnValue(
      of({ version: '1.0', lastModified: '2026-12-01T00:00:00Z', groups: [] })
    );

    const currentUserSignal = signal({ id: 'u-1', permissions: grantedPermissions });

    return TestBed.configureTestingModule({
      imports: [ConfigurationPageComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap(initialTab ? { tab: initialTab } : {})),
          },
        },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
        { provide: BourseService, useValue: bourseSpy },
        { provide: SystemSettingsService, useValue: settingsSpy },
        { provide: EmailSettingsService, useValue: emailSpy },
        { provide: FormSchemaService, useValue: schemaSpy },
        {
          provide: ToastService,
          useValue: jasmine.createSpyObj<ToastService>('ToastService', ['success', 'info', 'warning', 'error', 'fromApiError']),
        },
        {
          provide: SessionService,
          useValue: {
            currentUser: currentUserSignal,
            getCurrentUser: () => currentUserSignal(),
            hasPermission: (p: string) => grantedPermissions.includes(p),
            hasAnyPermission: (ps: string[]) => ps.some((p) => grantedPermissions.includes(p)),
          },
        },
      ],
    }).compileComponents();
  }

  it('mounts only Bourses tab and avoids 403 calls when user only holds BOURSE_READ', async () => {
    await configure(['BOURSE_READ'], 'settings');

    const fixture: ComponentFixture<ConfigurationPageComponent> = TestBed.createComponent(
      ConfigurationPageComponent
    );
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.activeTab()).toBe('bourses');
    expect(component.showSettingsRail()).toBeFalse();
    expect(bourseSpy.getAllBourses).toHaveBeenCalled();
    expect(settingsSpy.getAllSettings).not.toHaveBeenCalled();
    expect(emailSpy.getEmailStatus).not.toHaveBeenCalled();
    expect(schemaSpy.getFormSchema).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('aside')).toBeNull();
  });

  it('opens requested settings tab and shows settings rail when user holds SETTINGS_UPDATE', async () => {
    await configure(['BOURSE_MANAGE', 'SETTINGS_UPDATE'], 'settings');

    const fixture: ComponentFixture<ConfigurationPageComponent> = TestBed.createComponent(
      ConfigurationPageComponent
    );
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.activeTab()).toBe('settings');
    expect(component.showSettingsRail()).toBeTrue();
    expect(fixture.nativeElement.querySelector('aside')).not.toBeNull();
    expect(settingsSpy.getAllSettings).toHaveBeenCalled();
  });

  it('opens Ajouter une bourse modal and submits createBourse via DOM clicks', async () => {
    await configure(['BOURSE_MANAGE'], 'bourses');

    const fixture: ComponentFixture<ConfigurationPageComponent> = TestBed.createComponent(
      ConfigurationPageComponent
    );
    fixture.detectChanges();

    const addBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Ajouter une bourse'));
    expect(addBtn).toBeTruthy();
    addBtn!.click();
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();

    const libelleInput = dialog.querySelector('#bourseLibelleInput') as HTMLInputElement;
    const montantInput = dialog.querySelector('#bourseMontantInput') as HTMLInputElement;
    libelleInput.value = 'Bourse Excellence';
    libelleInput.dispatchEvent(new Event('input'));
    montantInput.value = '50000';
    montantInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const saveBtn = Array.from(
      dialog.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Enregistrer'));
    expect(saveBtn).toBeTruthy();
    expect(saveBtn!.disabled).toBeFalse();
    saveBtn!.click();
    fixture.detectChanges();

    expect(bourseSpy.createBourse).toHaveBeenCalledWith({
      id: 0,
      libelle: 'Bourse Excellence',
      montant: 50000,
    });
  });
});
