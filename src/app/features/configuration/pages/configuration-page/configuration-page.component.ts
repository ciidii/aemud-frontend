import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ClubAdminComponent} from '../../club/club-admin/club-admin.component';
import {CommissionAdminComponent} from '../../commission/commission-admin/commission-admin.component';
import {BourseAdminComponent} from '../../bourse/bourse-admin/bourse-admin.component';
import {FormSchemaAdminComponent} from '../../form-schema/form-schema-admin.component';
import {SystemSettingsAdminComponent} from '../../system-settings/system-settings-admin.component';
import {ThemeService} from '../../../../core/services/theme.service';
import {LucideMoon, LucideSun} from '@lucide/angular';

@Component({
    selector: 'app-configuration-page',
    imports: [
      ClubAdminComponent,
      CommissionAdminComponent,
      BourseAdminComponent,
      FormSchemaAdminComponent,
      SystemSettingsAdminComponent,
      LucideSun,
      LucideMoon,
    ],
    templateUrl: './configuration-page.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './configuration-page.component.css'
})
export class ConfigurationPageComponent {
  readonly themeService = inject(ThemeService);
}
