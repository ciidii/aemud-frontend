import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {environment} from '../../../../environments/environment';
import {
  EmailMonitoringStatusDto,
  EmailSettingsService,
  EmailTestResultDto,
} from './email-settings.service';

describe('EmailSettingsService', () => {
  let service: EmailSettingsService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.API_URL}/settings/email`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EmailSettingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getEmailStatus fetches status and unwraps data', () => {
    const mockStatus = {
      provider: 'BREVO',
      status: 'OPERATIONAL',
      statusLabel: 'Opérationnel',
      apiKeyConfigured: true,
      maskedApiKey: 'xkeysib-****1234',
    } as EmailMonitoringStatusDto;

    let actual: EmailMonitoringStatusDto | undefined;
    service.getEmailStatus().subscribe((data) => (actual = data));

    const req = httpMock.expectOne(`${baseUrl}/status`);
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: mockStatus });

    expect(actual).toEqual(mockStatus);
  });

  it('checkEmailHealth triggers POST /check and unwraps data', () => {
    const mockStatus = {
      provider: 'BREVO',
      status: 'DEGRADED',
      statusLabel: 'Attention requise',
      warnings: ['Expéditeur non vérifié'],
    } as EmailMonitoringStatusDto;

    let actual: EmailMonitoringStatusDto | undefined;
    service.checkEmailHealth().subscribe((data) => (actual = data));

    const req = httpMock.expectOne(`${baseUrl}/check`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ success: true, data: mockStatus });

    expect(actual).toEqual(mockStatus);
  });

  it('sendTestEmail posts payload and unwraps result', () => {
    const mockResult = {
      sent: true,
      provider: 'BREVO',
      toEmail: 'admin@aemud.org',
      messageId: '<msg-42@brevo>',
      latencyMs: 95,
    } as EmailTestResultDto;

    let actual: EmailTestResultDto | undefined;
    service
      .sendTestEmail({ toEmail: 'admin@aemud.org', subject: 'Test', message: 'Bonjour' })
      .subscribe((res) => (actual = res));

    const req = httpMock.expectOne(`${baseUrl}/test`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      toEmail: 'admin@aemud.org',
      subject: 'Test',
      message: 'Bonjour',
    });
    req.flush({ success: true, data: mockResult });

    expect(actual).toEqual(mockResult);
  });
});
