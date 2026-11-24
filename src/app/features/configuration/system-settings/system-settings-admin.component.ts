import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideCheckCircle2, LucideCoins, LucideSmartphone, LucideWallet } from '@lucide/angular';
import { ToastrService } from 'ngx-toastr';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiSectionComponent,
  UiSkeletonComponent,
} from '../../../shared/ui';
import { SystemSettingModel, SystemSettingsService } from '../services/system-settings.service';

@Component({
  selector: 'app-system-settings-admin',
  imports: [
    FormsModule,
    UiSectionComponent,
    UiFormFieldComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    LucideCoins,
    LucideWallet,
    LucideSmartphone,
    LucideCheckCircle2,
  ],
  templateUrl: './system-settings-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./system-settings-admin.component.scss'],
})
export class SystemSettingsAdminComponent implements OnInit {
  private readonly systemSettingsService = inject(SystemSettingsService);
  private readonly toastr = inject(ToastrService);

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly initialRegistrationFee = signal<number>(2000);
  readonly reregistrationFee = signal<number>(1000);
  readonly wavePaymentPhone = signal<string>('+221 77 123 45 67');
  readonly orangeMoneyPhone = signal<string>('+221 78 123 45 67');

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.systemSettingsService.getAllSettings().subscribe({
      next: settings => {
        this.populateForm(settings);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Impossible de charger les paramètres système.');
        this.toastr.error('Impossible de charger les paramètres système.', 'Erreur');
      },
    });
  }

  private populateForm(settings: SystemSettingModel[]): void {
    for (const s of settings) {
      switch (s.key) {
        case 'REGISTRATION_FEE_INITIAL':
          this.initialRegistrationFee.set(parseFloat(s.value) || 2000);
          break;
        case 'REGISTRATION_FEE_REREGISTRATION':
          this.reregistrationFee.set(parseFloat(s.value) || 1000);
          break;
        case 'WAVE_PAYMENT_PHONE':
          this.wavePaymentPhone.set(s.value || '+221 77 123 45 67');
          break;
        case 'ORANGE_MONEY_PHONE':
          this.orangeMoneyPhone.set(s.value || '+221 78 123 45 67');
          break;
      }
    }
  }

  saveSettings(): void {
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
        value: this.wavePaymentPhone(),
        description: 'Numéro Wave officiel AEMUD pour les réceptions de paiements.',
      },
      {
        key: 'ORANGE_MONEY_PHONE',
        value: this.orangeMoneyPhone(),
        description: 'Numéro Orange Money officiel AEMUD pour les paiements.',
      },
    ];

    this.systemSettingsService.updateAllSettings(settingsToSave).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toastr.success('Paramètres des frais et moyens de paiement mis à jour avec succès.', 'Succès');
      },
      error: () => {
        this.isSaving.set(false);
        this.toastr.error("Erreur lors de l'enregistrement des paramètres.", 'Erreur');
      },
    });
  }
}
