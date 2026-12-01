import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, throwError} from 'rxjs';
import {FormErrorService} from '../../../core/services/form-error.service';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {
  EmailMonitoringStatusDto,
  EmailSettingsService,
  EmailTestResultDto,
} from '../services/email-settings.service';
import {EmailMonitoringAdminComponent} from './email-monitoring-admin.component';

function buildStatus(overrides: Partial<EmailMonitoringStatusDto> = {}): EmailMonitoringStatusDto {
  return {
    provider: 'BREVO',
    status: 'OPERATIONAL',
    statusLabel: 'Opérationnel',
    apiKeyConfigured: true,
    maskedApiKey: 'xkeysib-****1234',
    apiKeyLength: 36,
    senderEmail: 'contact@aemud.org',
    senderName: 'AEMUD',
    usingDefaultSender: false,
    senderSyntaxValid: true,
    senderVerifiedInProvider: true,
    accountEmail: 'bureau@aemud.org',
    accountCompanyName: 'AEMUD',
    accountPlan: 'free',
    remainingCredits: 250,
    activeProfile: 'dev',
    lastCheckedAt: '2026-11-29T21:55:00Z',
    lastCheckLatencyMs: 84,
    lastCheckError: null,
    lastTestAt: null,
    lastTestRecipient: null,
    lastTestSuccess: null,
    lastTestMessageId: null,
    lastTestLatencyMs: null,
    lastTestError: null,
    warnings: [],
    ...overrides,
  };
}

describe('EmailMonitoringAdminComponent', () => {
  let component: EmailMonitoringAdminComponent;
  let fixture: ComponentFixture<EmailMonitoringAdminComponent>;
  let emailServiceSpy: jasmine.SpyObj<EmailSettingsService>;
  let sessionSpy: jasmine.SpyObj<SessionService>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let formErrorSpy: jasmine.SpyObj<FormErrorService>;

  beforeEach(async () => {
    emailServiceSpy = jasmine.createSpyObj<EmailSettingsService>('EmailSettingsService', [
      'getEmailStatus',
      'checkEmailHealth',
      'sendTestEmail',
    ]);
    sessionSpy = jasmine.createSpyObj<SessionService>('SessionService', [
      'hasAnyPermission',
      'hasPermission',
      'getCurrentUser',
    ]);
    toastSpy = jasmine.createSpyObj<ToastService>('ToastService', [
      'success',
      'warning',
      'error',
      'validationWarning',
      'fromApiError',
    ]);
    formErrorSpy = jasmine.createSpyObj<FormErrorService>('FormErrorService', [
      'clearServerErrors',
      'handleServerErrors',
    ]);

    sessionSpy.hasAnyPermission.and.returnValue(true);
    sessionSpy.hasPermission.and.returnValue(true);
    sessionSpy.getCurrentUser.and.returnValue({
      id: 'user-1',
      username: 'admin@aemud.org',
      locked: false,
      forcePasswordChange: false,
      memberId: 'm-1',
      roles: ['ADMIN'],
    });

    emailServiceSpy.getEmailStatus.and.returnValue(of(buildStatus({ status: 'UNVERIFIED', statusLabel: 'Non vérifié' })));
    emailServiceSpy.checkEmailHealth.and.returnValue(of(buildStatus()));

    await TestBed.configureTestingModule({
      imports: [EmailMonitoringAdminComponent],
      providers: [
        { provide: EmailSettingsService, useValue: emailServiceSpy },
        { provide: SessionService, useValue: sessionSpy },
        { provide: ToastService, useValue: toastSpy },
        { provide: FormErrorService, useValue: formErrorSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmailMonitoringAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads status, auto-triggers live check when UNVERIFIED, and prefills recipient email', () => {
    expect(emailServiceSpy.getEmailStatus).toHaveBeenCalled();
    expect(emailServiceSpy.checkEmailHealth).toHaveBeenCalled();
    expect(component.status()?.status).toBe('OPERATIONAL');
    expect(component.testForm.controls.toEmail.value).toBe('admin@aemud.org');
    expect(toastSpy.success).not.toHaveBeenCalled();
  });

  it('shows warning toast when manual check returns UNCONFIGURED', () => {
    emailServiceSpy.checkEmailHealth.and.returnValue(
      of(buildStatus({
        status: 'UNCONFIGURED',
        statusLabel: 'Non configuré',
        apiKeyConfigured: false,
        maskedApiKey: '(absente)',
        warnings: ['Clé API Brevo non configurée.'],
      }))
    );

    component.runHealthCheck(true);

    expect(component.status()?.status).toBe('UNCONFIGURED');
    expect(toastSpy.warning).toHaveBeenCalledWith('Service email non configuré sur le serveur.');
  });

  it('validates invalid recipient email before calling API', () => {
    component.testForm.patchValue({ toEmail: 'invalid-email' });
    component.sendTestEmail();

    expect(emailServiceSpy.sendTestEmail).not.toHaveBeenCalled();
    expect(toastSpy.validationWarning).toHaveBeenCalled();
    expect(component.getControlErrorMessage('toEmail', 'Adresse email')).toContain('valide');
  });

  it('sends test email and displays success result + refreshed monitoring state', () => {
    const updatedStatus = buildStatus({
      lastTestAt: '2026-11-29T22:10:00Z',
      lastTestRecipient: 'dest@aemud.org',
      lastTestSuccess: true,
      lastTestMessageId: '<msg-101@brevo>',
      lastTestLatencyMs: 120,
    });
    const result: EmailTestResultDto = {
      sent: true,
      provider: 'BREVO',
      toEmail: 'dest@aemud.org',
      senderEmail: 'contact@aemud.org',
      senderName: 'AEMUD',
      subject: 'Test',
      messageId: '<msg-101@brevo>',
      latencyMs: 120,
      sentAt: '2026-11-29T22:10:00Z',
      monitoringStatus: updatedStatus,
    };
    emailServiceSpy.sendTestEmail.and.returnValue(of(result));

    component.testForm.patchValue({
      toEmail: ' dest@aemud.org ',
      subject: 'Test',
      message: 'Corps diagnostic',
    });
    component.sendTestEmail();

    expect(emailServiceSpy.sendTestEmail).toHaveBeenCalledWith({
      toEmail: 'dest@aemud.org',
      subject: 'Test',
      message: 'Corps diagnostic',
    });
    expect(component.lastSentResult()).toEqual(result);
    expect(component.status()?.lastTestMessageId).toBe('<msg-101@brevo>');
    expect(toastSpy.success).toHaveBeenCalled();
  });

  it('delegates server failure on sendTestEmail to FormErrorService and refreshes status', () => {
    const httpError = { status: 400, error: { message: 'Clé API Brevo invalide' } };
    emailServiceSpy.sendTestEmail.and.returnValue(throwError(() => httpError));
    emailServiceSpy.getEmailStatus.calls.reset();

    component.testForm.patchValue({ toEmail: 'dest@aemud.org' });
    component.sendTestEmail();

    expect(formErrorSpy.handleServerErrors).toHaveBeenCalled();
    expect(emailServiceSpy.getEmailStatus).toHaveBeenCalled();
  });
});
