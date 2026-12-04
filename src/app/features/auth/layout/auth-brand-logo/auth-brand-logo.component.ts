import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {ThemeService} from '../../../../core/services/theme.service';

@Component({
  selector: 'app-auth-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'hidden lg:flex items-center',
  },
  template: `
    <img
      [src]="logoSrc()"
      alt="AEMUD — Association des Étudiants Musulmans de Dakar"
      class="h-10 w-auto max-w-[230px] object-contain"
      decoding="async"
    />
  `,
})
export class AuthBrandLogoComponent {
  private readonly themeService = inject(ThemeService);

  readonly logoSrc = computed(() =>
    this.themeService.theme() === 'dark'
      ? 'assets/background/logo_aemud_dark.png'
      : 'assets/background/logo_aemud_Plan_de_travail_1.png'
  );
}
