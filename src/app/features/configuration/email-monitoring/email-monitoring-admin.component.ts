import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {
  LucideCheckCircle2,
  LucideCircleAlert,
  LucideMail,
  LucideSend,
  LucideShieldCheck,
} from '@lucide/angular';
import {FormErrorService} from '../../../core/services/form-error.service';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {
  focusFirstInvalidControl,
  getControlError,
  hasControlError,
} from '../../../core/utils/form-error.utils';
import {UiBadgeComponent, UiBadgeVariant} from '../../../shared/ui/badge/ui-badge.component';
import {UiButtonDirective} from '../../../shared/ui/button/ui-button.directive';
import {UiCalloutComponent} from '../../../shared/ui/data-display/ui-callout.component';
import {
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
} from '../../../shared/ui/data-display/ui-description-list.component';
import {UiSectionComponent} from '../../../shared/ui/data-display/ui-section.component';
import {UiControlDirective} from '../../../shared/ui/form-field/ui-control.directive';
import {UiFormFieldComponent} from '../../../shared/ui/form-field/ui-form-field.component';
import {UiKpiCardComponent} from '../../../shared/ui/page-shell/ui-kpi-card.component';
import {UiSkeletonComponent} from '../../../shared/ui/skeleton/ui-skeleton.component';
import {UiErrorStateComponent} from '../../../shared/ui/states/ui-error-state.component';
import {UiTabComponent} from '../../../shared/ui/tabs/ui-tab.component';
import {UiTabIconDirective} from '../../../shared/ui/tabs/ui-tab-icon.directive';
import {UiTabsComponent} from '../../../shared/ui/tabs/ui-tabs.component';
import {
  EmailHealthStatus,
  EmailMonitoringStatusDto,
  EmailSettingsService,
  EmailTestResultDto,
} from '../services/email-settings.service';

const STATUS_BADGE_MAP: Record<EmailHealthStatus, UiBadgeVariant> = {
  OPERATIONAL: 'success',
  DEGRADED: 'warning',
  UNVERIFIED: 'info',
  UNCONFIGURED: 'warning',
  ERROR: 'danger',
};

@Component({
  selector: 'app-email-monitoring-admin',
  imports: [
    ReactiveFormsModule,
    UiSectionComponent,
    UiKpiCardComponent,
    UiBadgeComponent,
    UiCalloutComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    LucideMail,
    LucideShieldCheck,
    LucideSend,
    LucideCheckCircle2,
    LucideCircleAlert,
  ],
  templateUrl: './email-monitoring-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmailMonitoringAdminComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly emailSettingsService = inject(EmailSettingsService);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly canReadEmailStatus = computed(() =>
    this.sessionService.hasAnyPermission(['SETTINGS_READ', 'SETTINGS_UPDATE'])
  );
  readonly canSendTestEmail = computed(() =>
    this.sessionService.hasPermission('SETTINGS_UPDATE')
  );

  readonly isLoading = signal<boolean>(false);
  readonly isChecking = signal<boolean>(false);
  readonly isSendingTest = signal<boolean>(false);
  readonly loadError = signal<string | null>(null);
  readonly status = signal<EmailMonitoringStatusDto | null>(null);
  readonly lastSentResult = signal<EmailTestResultDto | null>(null);
  readonly testFormSubmitted = signal<boolean>(false);
  readonly activeSubTab = signal<'health' | 'test'>('health');

  readonly testForm = this.fb.nonNullable.group({
    toEmail: ['', [Validators.required, Validators.email]],
    subject: ['', [Validators.maxLength(160)]],
    message: ['', [Validators.maxLength(2000)]],
  });

  readonly statusBadgeVariant = computed<UiBadgeVariant>(() => {
    const current = this.status();
    return current ? STATUS_BADGE_MAP[current.status] : 'neutral';
  });

  readonly latencyDisplay = computed<string>(() => {
    const latency = this.status()?.lastCheckLatencyMs;
    return latency !== null && latency !== undefined ? `${latency} ms` : '—';
  });

  readonly creditsDisplay = computed<string>(() => {
    const credits = this.status()?.remainingCredits;
    if (credits === null || credits === undefined) {
      return '—';
    }
    return Number.isInteger(credits) ? String(credits) : credits.toFixed(0);
  });

  readonly senderVerificationTrend = computed<string>(() => {
    const s = this.status();
    if (!s) return '';
    if (s.senderVerifiedInProvider === true) return 'Expéditeur vérifié';
    if (s.senderVerifiedInProvider === false) return 'Expéditeur non vérifié';
    if (s.usingDefaultSender) return 'Expéditeur par défaut';
    return 'Vérification en attente';
  });

  readonly senderVerificationTone = computed<'positive' | 'negative' | 'neutral'>(() => {
    const s = this.status();
    if (!s) return 'neutral';
    if (s.senderVerifiedInProvider === true) return 'positive';
    if (s.senderVerifiedInProvider === false) return 'negative';
    return 'neutral';
  });

  ngOnInit(): void {
    this.prefillRecipientFromSession();
    if (this.canReadEmailStatus()) {
      this.loadStatus();
    }
  }

  private prefillRecipientFromSession(): void {
    const username = this.sessionService.getCurrentUser()?.username?.trim();
    if (username && username.includes('@') && !this.testForm.controls.toEmail.value) {
      this.testForm.controls.toEmail.setValue(username);
    }
  }

  loadStatus(): void {
    if (!this.canReadEmailStatus()) {
      return;
    }

    this.isLoading.set(true);
    this.loadError.set(null);

    this.emailSettingsService.getEmailStatus().subscribe({
      next: (data) => {
        this.status.set(data);
        this.isLoading.set(false);
        if (data.apiKeyConfigured && data.status === 'UNVERIFIED') {
          this.runHealthCheck(false);
        }
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.loadError.set("Impossible de charger l'état du service email.");
        this.toastService.fromApiError(err, "Impossible de charger l'état du service email.");
      },
    });
  }

  runHealthCheck(showFeedback = true): void {
    if (!this.canReadEmailStatus() || this.isChecking()) {
      return;
    }

    this.isChecking.set(true);
    this.emailSettingsService.checkEmailHealth().subscribe({
      next: (data) => {
        this.status.set(data);
        this.isChecking.set(false);
        if (!showFeedback) {
          return;
        }
        if (data.status === 'OPERATIONAL') {
          this.toastService.success('Connexion au service email opérationnelle.', {
            description: data.lastCheckLatencyMs
              ? `Réponse Brevo en ${data.lastCheckLatencyMs} ms.`
              : undefined,
          });
        } else if (data.status === 'DEGRADED') {
          this.toastService.warning('Connexion établie avec avertissements.', {
            description: data.warnings[0] ?? undefined,
          });
        } else if (data.status === 'UNCONFIGURED') {
          this.toastService.warning('Service email non configuré sur le serveur.');
        } else {
          this.toastService.error('Diagnostic email en erreur.', {
            description: data.lastCheckError ?? undefined,
          });
        }
      },
      error: (err: unknown) => {
        this.isChecking.set(false);
        if (showFeedback) {
          this.toastService.fromApiError(err, 'Impossible de vérifier la connexion email.');
        }
      },
    });
  }

  onSubTabChange(tab: string): void {
    if (tab === 'health' || tab === 'test') {
      this.activeSubTab.set(tab);
    }
  }

  trimRecipientEmail(): void {
    const raw = this.testForm.controls.toEmail.value;
    const trimmed = raw.trim();
    if (trimmed !== raw) {
      this.testForm.controls.toEmail.setValue(trimmed);
    }
  }

  sendTestEmail(): void {
    if (!this.canSendTestEmail() || this.isSendingTest()) {
      return;
    }

    this.trimRecipientEmail();
    this.testFormSubmitted.set(true);
    this.formErrorService.clearServerErrors(this.testForm);

    if (this.testForm.invalid) {
      this.testForm.markAllAsTouched();
      this.toastService.validationWarning(
        "Veuillez saisir une adresse email valide avant d'envoyer le test."
      );
      queueMicrotask(() => focusFirstInvalidControl(this.elementRef.nativeElement));
      return;
    }

    const raw = this.testForm.getRawValue();
    this.isSendingTest.set(true);
    this.lastSentResult.set(null);

    this.emailSettingsService
      .sendTestEmail({
        toEmail: raw.toEmail.trim(),
        subject: raw.subject.trim() || null,
        message: raw.message.trim() || null,
      })
      .subscribe({
        next: (result) => {
          this.isSendingTest.set(false);
          this.lastSentResult.set(result);
          if (result.monitoringStatus) {
            this.status.set(result.monitoringStatus);
          }
          this.toastService.success(`Email de test envoyé à ${result.toEmail}.`, {
            description: result.messageId
              ? `ID message Brevo : ${result.messageId} (${result.latencyMs} ms)`
              : `Expédié en ${result.latencyMs} ms`,
          });
        },
        error: (err: unknown) => {
          this.isSendingTest.set(false);
          this.formErrorService.handleServerErrors(err, this.testForm, {
            fallbackMessage: "Échec de l'envoi de l'email de test.",
            rootElement: this.elementRef.nativeElement,
          });
          this.refreshStatusSilently();
        },
      });
  }

  private refreshStatusSilently(): void {
    if (!this.canReadEmailStatus()) {
      return;
    }
    this.emailSettingsService.getEmailStatus().subscribe({
      next: (data) => this.status.set(data),
      error: () => {
        // Silencieux : le toast d'erreur d'envoi est déjà affiché.
      },
    });
  }

  getControlErrorMessage(
    controlName: 'toEmail' | 'subject' | 'message',
    label: string
  ): string | null {
    const control = this.testForm.controls[controlName];
    if (!hasControlError(control, this.testFormSubmitted())) {
      return null;
    }
    return getControlError(control, { label }) || null;
  }

  controlState(controlName: 'toEmail' | 'subject' | 'message'): 'default' | 'invalid' {
    return this.getControlErrorMessage(controlName, '') ? 'invalid' : 'default';
  }

  formatTimestamp(isoDate: string | null | undefined): string {
    if (!isoDate) {
      return '—';
    }
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
      return '—';
    }
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(parsed);
  }
}
