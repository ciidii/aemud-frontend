import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {LucideArrowUpRight, LucideMoon, LucideSun} from '@lucide/angular';
import {ThemeService} from '../../../../core/services/theme.service';
import {ImagePanelComponent} from '../image-panel/image-panel.component';

@Component({
  selector: 'app-auth-layout',
  templateUrl: './auth-layout.component.html',
  styleUrls: ['./auth-layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ImagePanelComponent, LucideArrowUpRight, LucideSun, LucideMoon],
})
export class AuthLayoutComponent {
  protected readonly themeService = inject(ThemeService);
  readonly isDark = computed(() => this.themeService.theme() === 'dark');

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
