import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  LucideAward,
  LucideClipboardList,
  LucideMoon,
  LucidePalette,
  LucideSlidersHorizontal,
  LucideSun,
} from '@lucide/angular';
import { ThemeService } from '../../../../core/services/theme.service';
import {
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import { BourseAdminComponent } from '../../bourse/bourse-admin/bourse-admin.component';
import { FormSchemaAdminComponent } from '../../form-schema/form-schema-admin.component';
import { SystemSettingsAdminComponent } from '../../system-settings/system-settings-admin.component';

@Component({
  selector: 'app-configuration-page',
  imports: [
    BourseAdminComponent,
    FormSchemaAdminComponent,
    SystemSettingsAdminComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiSectionComponent,
    UiBadgeComponent,
    LucideAward,
    LucideClipboardList,
    LucideSlidersHorizontal,
    LucidePalette,
    LucideSun,
    LucideMoon,
  ],
  templateUrl: './configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './configuration-page.component.css',
})
export class ConfigurationPageComponent {
  readonly themeService = inject(ThemeService);
  readonly activeTab = signal<string>('bourses');

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Administration' },
    { label: 'Paramétrage' },
  ];
}
