import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LucideGitBranch, LucideUsers } from '@lucide/angular';
import {
  UiBreadcrumbItem,
  UiCardComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import { ClubAdminComponent } from '../../club/club-admin/club-admin.component';
import { CommissionAdminComponent } from '../../commission/commission-admin/commission-admin.component';

@Component({
  selector: 'app-organisation-page',
  imports: [
    ClubAdminComponent,
    CommissionAdminComponent,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiCardComponent,
    LucideUsers,
    LucideGitBranch,
  ],
  templateUrl: './organisation-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './organisation-page.component.css',
})
export class OrganisationPageComponent {
  readonly activeTab = signal<string>('clubs');

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Gestion' },
    { label: 'Organisation' },
  ];
}
