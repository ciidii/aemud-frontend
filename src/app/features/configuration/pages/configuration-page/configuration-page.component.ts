import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideAward,
  LucideClipboardList,
  LucideCloudUpload,
  LucideMail,
  LucidePlus,
  LucideRefreshCw,
  LucideSlidersHorizontal,
} from '@lucide/angular';
import {SessionService} from '../../../../core/services/session.service';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiPageHeaderComponent,
  UiPageShellComponent,
} from '../../../../shared/ui';
import {BourseAdminComponent} from '../../bourse/bourse-admin/bourse-admin.component';
import {EmailMonitoringAdminComponent} from '../../email-monitoring/email-monitoring-admin.component';
import {FormSchemaAdminComponent} from '../../form-schema/form-schema-admin.component';
import {SystemSettingsAdminComponent} from '../../system-settings/system-settings-admin.component';

type ConfigTabId = 'bourses' | 'forms' | 'settings' | 'email';

interface ConfigNavItem {
  id: ConfigTabId;
  label: string;
  description: string;
  badge: string | number | null;
  badgeVariant: UiBadgeVariant;
  dirty: boolean;
}

interface ConfigNavGroup {
  title: string;
  items: ConfigNavItem[];
}

@Component({
  selector: 'app-configuration-page',
  imports: [
    BourseAdminComponent,
    FormSchemaAdminComponent,
    SystemSettingsAdminComponent,
    EmailMonitoringAdminComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiPageShellComponent,
    UiPageHeaderComponent,
    LucideAward,
    LucideClipboardList,
    LucideSlidersHorizontal,
    LucideMail,
    LucidePlus,
    LucideCloudUpload,
    LucideRefreshCw,
  ],
  templateUrl: './configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './configuration-page.component.css',
})
export class ConfigurationPageComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly bourseAdmin = viewChild(BourseAdminComponent);
  readonly formSchemaAdmin = viewChild(FormSchemaAdminComponent);
  readonly systemSettingsAdmin = viewChild(SystemSettingsAdminComponent);
  readonly emailMonitoringAdmin = viewChild(EmailMonitoringAdminComponent);

  readonly canViewBourses = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasAnyPermission(['BOURSE_READ', 'BOURSE_MANAGE']);
  });
  readonly canManageBourses = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('BOURSE_MANAGE');
  });
  readonly canViewFormSchema = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasAnyPermission(['FORM_SCHEMA_UPDATE', 'FORM_SCHEMA_RESET']);
  });
  readonly canUpdateFormSchema = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('FORM_SCHEMA_UPDATE');
  });
  readonly canViewSettings = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasAnyPermission(['SETTINGS_READ', 'SETTINGS_UPDATE']);
  });
  readonly canUpdateSettings = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('SETTINGS_UPDATE');
  });

  readonly activeTab = signal<ConfigTabId>('bourses');

  readonly navGroups = computed<ConfigNavGroup[]>(() => {
    const groups: ConfigNavGroup[] = [];

    const membershipItems: ConfigNavItem[] = [];
    if (this.canViewBourses()) {
      membershipItems.push({
        id: 'bourses',
        label: 'Bourses',
        description: 'Barèmes et allocations',
        badge: this.bourseAdmin()?.boursesCount() ?? null,
        badgeVariant: 'neutral',
        dirty: false,
      });
    }
    if (this.canViewFormSchema()) {
      const dirty = this.formSchemaAdmin()?.hasUnsavedChanges() ?? false;
      membershipItems.push({
        id: 'forms',
        label: "Formulaire d'inscription",
        description: 'Sections, champs & aperçu',
        badge: dirty ? 'Modifié' : (this.formSchemaAdmin()?.sectionsCount() ?? null),
        badgeVariant: dirty ? 'warning' : 'neutral',
        dirty,
      });
    }
    if (this.canViewSettings()) {
      const dirty = this.systemSettingsAdmin()?.hasUnsavedChanges() ?? false;
      membershipItems.push({
        id: 'settings',
        label: 'Frais & Paiements',
        description: 'Tarifs SG, Wave & OM',
        badge: dirty ? 'Modifié' : null,
        badgeVariant: dirty ? 'warning' : 'neutral',
        dirty,
      });
    }

    if (membershipItems.length > 0) {
      groups.push({ title: 'Adhésions & Référentiels', items: membershipItems });
    }

    if (this.canViewSettings()) {
      const emailStatus = this.emailMonitoringAdmin()?.status();
      let badgeVariant: UiBadgeVariant = 'neutral';
      if (emailStatus?.status === 'OPERATIONAL') badgeVariant = 'success';
      else if (emailStatus?.status === 'ERROR') badgeVariant = 'danger';
      else if (emailStatus?.status === 'DEGRADED' || emailStatus?.status === 'UNCONFIGURED') {
        badgeVariant = 'warning';
      }

      groups.push({
        title: 'Système',
        items: [
          {
            id: 'email',
            label: 'Service Email',
            description: 'Passerelle Brevo & tests',
            badge: emailStatus?.statusLabel ?? null,
            badgeVariant,
            dirty: false,
          },
        ],
      });
    }

    return groups;
  });

  readonly flatNavItems = computed<ConfigNavItem[]>(() =>
    this.navGroups().flatMap((g) => g.items)
  );

  readonly showSettingsRail = computed(() => this.flatNavItems().length > 1);

  readonly breadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Administration' },
    { label: 'Paramétrage' },
  ];

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const requested = params.get('tab') as ConfigTabId | null;
        this.activeTab.set(this.resolveAllowedTab(requested));
      });
  }

  onSectionSelect(tabId: ConfigTabId): void {
    const resolved = this.resolveAllowedTab(tabId);
    this.activeTab.set(resolved);
    const defaultTab = this.getDefaultTab();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: resolved === defaultTab ? null : resolved },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openCreateBourse(): void {
    this.bourseAdmin()?.openBourseModal();
  }

  saveFormSchema(): void {
    this.formSchemaAdmin()?.saveSchema();
  }

  saveSystemSettings(): void {
    this.systemSettingsAdmin()?.saveSettings();
  }

  checkEmailHealth(): void {
    this.emailMonitoringAdmin()?.runHealthCheck(true);
  }

  private getDefaultTab(): ConfigTabId {
    if (this.canViewBourses()) return 'bourses';
    if (this.canViewFormSchema()) return 'forms';
    if (this.canViewSettings()) return 'settings';
    return 'bourses';
  }

  private resolveAllowedTab(requested: ConfigTabId | null): ConfigTabId {
    if (requested === 'bourses' && this.canViewBourses()) return 'bourses';
    if (requested === 'forms' && this.canViewFormSchema()) return 'forms';
    if (requested === 'settings' && this.canViewSettings()) return 'settings';
    if (requested === 'email' && this.canViewSettings()) return 'email';
    return this.getDefaultTab();
  }
}
