import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  LucideCheckCircle2,
  LucideCoins,
  LucideRotateCcw,
  LucideSmartphone,
  LucideWallet,
} from '@lucide/angular';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {parseAndValidatePhone} from '../../../core/utils/phone.utils';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../../shared/ui';
import {SystemSettingModel, SystemSettingsService} from '../services/system-settings.service';

interface SystemSettingsErrors {
  initialFee?: string;
  reregistrationFee?: string;
  wavePhone?: string;
  orangeMoneyPhone?: string;
}

interface SystemSettingsSnapshot {
  initialFee: number | null;
  reregistrationFee: number | null;
  wavePhone: string;
  orangeMoneyPhone: string;
}

@Component({
  selector: 'app-system-settings-admin',
  imports: [
    FormsModule,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiCalloutComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    LucideCoins,
    LucideWallet,
    LucideSmartphone,
    LucideCheckCircle2,
    LucideRotateCcw,
  ],
  templateUrl: './system-settings-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./system-settings-admin.component.scss'],
})
export class SystemSettingsAdminComponent implements OnInit {
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly validationErrors = signal<SystemSettingsErrors>({});

  readonly initialRegistrationFee = signal<number | null>(2000);
  readonly reregistrationFee = signal<number | null>(1000);
  readonly wavePaymentPhone = signal<string>('+221 77 123 45 67');
  readonly orangeMoneyPhone = signal<string>('+221 78 123 45 67');

  private readonly savedSnapshot = signal<SystemSettingsSnapshot | null>(null);

  readonly canUpdate = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('SETTINGS_UPDATE');
  });

  readonly hasUnsavedChanges = computed(() => {
    const snap = this.savedSnapshot();
    if (!snap) return false;
    return (
      snap.initialFee !== this.initialRegistrationFee() ||
      snap.reregistrationFee !== this.reregistrationFee() ||
      snap.wavePhone.trim() !== this.wavePaymentPhone().trim() ||
      snap.orangeMoneyPhone.trim() !== this.orangeMoneyPhone().trim()
    );
  });

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.systemSettingsService.getAllSettings().subscribe({
      next: (settings) => {
        this.populateForm(settings);
        this.captureSnapshot();
        this.validationErrors.set({});
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        const parsed = this.toastService.fromApiError(
          err,
          'Impossible de charger les paramètres système.'
        );
        this.errorMessage.set(parsed.message);
      },
    });
  }

  private populateForm(settings: SystemSettingModel[]): void {
    for (const s of settings) {
      switch (s.key) {
        case 'REGISTRATION_FEE_INITIAL': {
          const parsed = Number.parseFloat(s.value);
          this.initialRegistrationFee.set(Number.isFinite(parsed) ? parsed : 2000);
          break;
        }
        case 'REGISTRATION_FEE_REREGISTRATION': {
          const parsed = Number.parseFloat(s.value);
          this.reregistrationFee.set(Number.isFinite(parsed) ? parsed : 1000);
          break;
        }
        case 'WAVE_PAYMENT_PHONE':
          this.wavePaymentPhone.set(s.value || '+221 77 123 45 67');
          break;
        case 'ORANGE_MONEY_PHONE':
          this.orangeMoneyPhone.set(s.value || '+221 78 123 45 67');
          break;
      }
    }
  }

  private captureSnapshot(): void {
    this.savedSnapshot.set({
      initialFee: this.initialRegistrationFee(),
      reregistrationFee: this.reregistrationFee(),
      wavePhone: this.wavePaymentPhone().trim(),
      orangeMoneyPhone: this.orangeMoneyPhone().trim(),
    });
  }

  discardChanges(): void {
    const snap = this.savedSnapshot();
    if (!snap) return;
    this.initialRegistrationFee.set(snap.initialFee);
    this.reregistrationFee.set(snap.reregistrationFee);
    this.wavePaymentPhone.set(snap.wavePhone);
    this.orangeMoneyPhone.set(snap.orangeMoneyPhone);
    this.validationErrors.set({});
  }

  onInitialFeeChange(value: number | string | null): void {
    this.initialRegistrationFee.set(value === '' || value === null ? null : Number(value));
    this.clearFieldError('initialFee');
  }

  onReregistrationFeeChange(value: number | string | null): void {
    this.reregistrationFee.set(value === '' || value === null ? null : Number(value));
    this.clearFieldError('reregistrationFee');
  }

  onWavePhoneChange(value: string): void {
    this.wavePaymentPhone.set(value);
    this.clearFieldError('wavePhone');
  }

  onOrangeMoneyPhoneChange(value: string): void {
    this.orangeMoneyPhone.set(value);
    this.clearFieldError('orangeMoneyPhone');
  }

  private clearFieldError(field: keyof SystemSettingsErrors): void {
    this.validationErrors.update((curr) => {
      if (!curr[field]) return curr;
      const next = { ...curr };
      delete next[field];
      return next;
    });
  }

  private validateSettings(): boolean {
    const errors: SystemSettingsErrors = {};
    const initialFee = this.initialRegistrationFee();
    const reregFee = this.reregistrationFee();
    const wave = this.wavePaymentPhone().trim();
    const om = this.orangeMoneyPhone().trim();

    if (initialFee === null || !Number.isFinite(initialFee)) {
      errors.initialFee = 'Les frais de 1ère inscription sont obligatoires.';
    } else if (initialFee < 0) {
      errors.initialFee = 'Le montant ne peut pas être négatif.';
    }

    if (reregFee === null || !Number.isFinite(reregFee)) {
      errors.reregistrationFee = 'Les frais de réinscription sont obligatoires.';
    } else if (reregFee < 0) {
      errors.reregistrationFee = 'Le montant ne peut pas être négatif.';
    }

    if (!wave) {
      errors.wavePhone = 'Le numéro Wave officiel est obligatoire.';
    } else {
      const waveCheck = parseAndValidatePhone(wave);
      if (!waveCheck.valid) {
        errors.wavePhone = waveCheck.errorMessage || 'Numéro Wave invalide.';
      }
    }

    if (!om) {
      errors.orangeMoneyPhone = 'Le numéro Orange Money officiel est obligatoire.';
    } else {
      const omCheck = parseAndValidatePhone(om);
      if (!omCheck.valid) {
        errors.orangeMoneyPhone = omCheck.errorMessage || 'Numéro Orange Money invalide.';
      }
    }

    this.validationErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  saveSettings(): void {
    if (!this.canUpdate() || this.isSaving()) return;
    if (!this.validateSettings()) {
      this.toastService.validationWarning(
        "Veuillez corriger les paramètres invalides avant d'enregistrer."
      );
      return;
    }

    this.isSaving.set(true);

    const settingsToSave: SystemSettingModel[] = [
      {
        key: 'REGISTRATION_FEE_INITIAL',
        value: String(this.initialRegistrationFee()),
        description: 'Frais de 1ère inscription pour nouvel étudiant (FCFA).',
      },
      {
        key: 'REGISTRATION_FEE_REREGISTRATION',
        value: String(this.reregistrationFee()),
        description: 'Frais de réinscription pour renouvellement de phase (FCFA).',
      },
      {
        key: 'WAVE_PAYMENT_PHONE',
        value: this.wavePaymentPhone().trim(),
        description: 'Numéro Wave officiel AEMUD pour les réceptions de paiements.',
      },
      {
        key: 'ORANGE_MONEY_PHONE',
        value: this.orangeMoneyPhone().trim(),
        description: 'Numéro Orange Money officiel AEMUD pour les paiements.',
      },
    ];

    this.systemSettingsService.updateAllSettings(settingsToSave).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.captureSnapshot();
        this.toastService.success('Paramètres mis à jour avec succès.', {
          description: 'Les frais et moyens de paiement ont été enregistrés.',
        });
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        this.toastService.fromApiError(err, "Erreur lors de l'enregistrement des paramètres.");
      },
    });
  }
}
