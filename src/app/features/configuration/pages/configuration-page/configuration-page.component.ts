import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {
  LucideAward,
  LucideClipboardList,
  LucideSlidersHorizontal,
} from '@lucide/angular';
import {
  UiBreadcrumbItem,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import {BourseAdminComponent} from '../../bourse/bourse-admin/bourse-admin.component';
import {FormSchemaAdminComponent} from '../../form-schema/form-schema-admin.component';
import {SystemSettingsAdminComponent} from '../../system-settings/system-settings-admin.component';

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
    LucideAward,
    LucideClipboardList,
    LucideSlidersHorizontal,
  ],
  templateUrl: './configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './configuration-page.component.css',
})
export class ConfigurationPageComponent {
  readonly activeTab = signal<string>('bourses');

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Paramétrage' },
  ];
}
