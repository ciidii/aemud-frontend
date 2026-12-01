import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {LucideGitBranch, LucidePlus, LucideUsers} from '@lucide/angular';
import {SessionService} from '../../../../core/services/session.service';
import {UiButtonDirective} from '../../../../shared/ui/button/ui-button.directive';
import {UiPageHeaderComponent} from '../../../../shared/ui/card/ui-page-header.component';
import {UiPageShellComponent} from '../../../../shared/ui/page-shell/ui-page-shell.component';
import {UiTabIconDirective} from '../../../../shared/ui/tabs/ui-tab-icon.directive';
import {UiTabComponent} from '../../../../shared/ui/tabs/ui-tab.component';
import {UiTabsComponent} from '../../../../shared/ui/tabs/ui-tabs.component';
import {ClubAdminComponent} from '../../club/club-admin/club-admin.component';
import {CommissionAdminComponent} from '../../commission/commission-admin/commission-admin.component';

type OrganisationTab = 'clubs' | 'commissions';

@Component({
  selector: 'app-organisation-page',
  imports: [
    ClubAdminComponent,
    CommissionAdminComponent,
    UiButtonDirective,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    LucideGitBranch,
    LucidePlus,
    LucideUsers,
  ],
  templateUrl: './organisation-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./organisation-page.component.css'],
})
export class OrganisationPageComponent {
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly clubAdmin = viewChild(ClubAdminComponent);
  readonly commissionAdmin = viewChild(CommissionAdminComponent);

  readonly activeTab = signal<string>(
    this.route.snapshot.queryParamMap.get('tab') === 'commissions' ? 'commissions' : 'clubs'
  );

  readonly canManageClubs = this.sessionService.canManageClubs();
  readonly canManageCommissions = this.sessionService.canManageCommissions();

  readonly canCreateCurrentTab = computed(() =>
    this.activeTab() === 'commissions' ? this.canManageCommissions : this.canManageClubs
  );

  readonly createActionLabel = computed(() =>
    this.activeTab() === 'commissions' ? 'Ajouter une commission' : 'Ajouter un club'
  );

  constructor() {
    effect(() => {
      const tab: OrganisationTab = this.activeTab() === 'commissions' ? 'commissions' : 'clubs';
      const currentParam = this.route.snapshot.queryParamMap.get('tab');
      const expectedParam = tab === 'commissions' ? 'commissions' : null;
      if (currentParam !== expectedParam) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { tab: expectedParam },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    });
  }

  openCreateModal(): void {
    if (this.activeTab() === 'commissions') {
      this.commissionAdmin()?.openCommissionModal();
    } else {
      this.clubAdmin()?.openClubModal();
    }
  }
}
