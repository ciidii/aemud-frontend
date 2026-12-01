import {HttpClient} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';
import {Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {environment} from '../../../../environments/environment';
import {ResponseEntityApi} from '../../../core/models/response-entity-api';

export type EmailHealthStatus =
  | 'OPERATIONAL'
  | 'DEGRADED'
  | 'UNVERIFIED'
  | 'UNCONFIGURED'
  | 'ERROR';

export interface EmailMonitoringStatusDto {
  provider: string;
  status: EmailHealthStatus;
  statusLabel: string;
  apiKeyConfigured: boolean;
  maskedApiKey: string;
  apiKeyLength: number;
  senderEmail: string;
  senderName: string;
  usingDefaultSender: boolean;
  senderSyntaxValid: boolean;
  senderVerifiedInProvider: boolean | null;
  accountEmail: string | null;
  accountCompanyName: string | null;
  accountPlan: string | null;
  remainingCredits: number | null;
  activeProfile: string;
  lastCheckedAt: string | null;
  lastCheckLatencyMs: number | null;
  lastCheckError: string | null;
  lastTestAt: string | null;
  lastTestRecipient: string | null;
  lastTestSuccess: boolean | null;
  lastTestMessageId: string | null;
  lastTestLatencyMs: number | null;
  lastTestError: string | null;
  warnings: string[];
}

export interface EmailTestRequestDto {
  toEmail: string;
  subject?: string | null;
  message?: string | null;
}

export interface EmailTestResultDto {
  sent: boolean;
  provider: string;
  toEmail: string;
  senderEmail: string;
  senderName: string;
  subject: string;
  messageId: string | null;
  latencyMs: number;
  sentAt: string;
  monitoringStatus: EmailMonitoringStatusDto;
}

@Injectable({ providedIn: 'root' })
export class EmailSettingsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/settings/email`;

  getEmailStatus(): Observable<EmailMonitoringStatusDto> {
    return this.http
      .get<ResponseEntityApi<EmailMonitoringStatusDto>>(`${this.baseUrl}/status`)
      .pipe(map((res) => res?.data));
  }

  checkEmailHealth(): Observable<EmailMonitoringStatusDto> {
    return this.http
      .post<ResponseEntityApi<EmailMonitoringStatusDto>>(`${this.baseUrl}/check`, {})
      .pipe(map((res) => res?.data));
  }

  sendTestEmail(payload: EmailTestRequestDto): Observable<EmailTestResultDto> {
    return this.http
      .post<ResponseEntityApi<EmailTestResultDto>>(`${this.baseUrl}/test`, payload)
      .pipe(map((res) => res?.data));
  }
}
