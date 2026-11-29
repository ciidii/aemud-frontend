import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {
  LucideArrowLeft,
  LucideCalendarRange,
  LucideGitBranch,
  LucideLayers,
  LucideMonitor,
  LucideMoon,
  LucidePalette,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideSend,
  LucideShieldCheck,
  LucideSlidersHorizontal,
  LucideSmartphone,
  LucideSun,
  LucideTablet,
  LucideTrash,
  LucideTrendingUp,
  LucideUser,
  LucideUsers,
} from '@lucide/angular';
import {ThemeService} from '../../../core/services/theme.service';
import {ToastService} from '../../../core/services/toast.service';
import {
  UiAccordionComponent,
  UiAccordionItemComponent,
  UiAvatarComponent,
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiCardComponent,
  UiChoiceCardComponent,
  UiControlDirective,
  UiDataTableComponent,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiDialogService,
  UiDrawerComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiKpiCardComponent,
  UiListComponent,
  UiListRowComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiStepperComponent,
  UiStepperStep,
  UiSwitchComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTableCellDirective,
  UiTableColumn,
  UiTabsComponent,
  UiToolbarComponent,
} from '../../ui';
import {DesignSystemDemoDialogComponent} from './design-system-demo-dialog.component';

type PreviewViewport = 'desktop' | 'tablet' | 'mobile';
type ShowcaseSection = 'all' | 'structure' | 'display' | 'foundations' | 'atoms' | 'feedback' | 'patterns';

@Component({
  selector: 'app-design-system-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideArrowLeft,
    LucidePalette,
    LucideMonitor,
    LucideTablet,
    LucideSmartphone,
    LucideSun,
    LucideMoon,
    LucidePlus,
    LucideSearch,
    LucideSlidersHorizontal,
    LucideSend,
    LucideTrendingUp,
    LucideUsers,
    LucideUser,
    LucideGitBranch,
    LucidePencil,
    LucideTrash,
    LucideLayers,
    LucideCalendarRange,
    LucideShieldCheck,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiToolbarComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiKpiCardComponent,
    UiDataTableComponent,
    UiTableCellDirective,
    UiSectionComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiListComponent,
    UiListRowComponent,
    UiAccordionComponent,
    UiAccordionItemComponent,
    UiCalloutComponent,
    UiCardComponent,
    UiButtonDirective,
    UiBadgeComponent,
    UiAvatarComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiSwitchComponent,
    UiChoiceCardComponent,
    UiStepperComponent,
    UiDrawerComponent,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
  ],
  template: `
    <div class="min-h-dvh bg-canvas text-ink font-sans">
      <!-- Top Studio Bar -->
      <header class="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-line">
        <div class="max-w-[1400px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <a
              routerLink="/accueil"
              appUiButton
              variant="ghost"
              size="sm"
              aria-label="Retour à l'application"
              class="!px-2 sm:!px-3"
            >
              <svg lucideArrowLeft [size]="16" />
              <span class="hidden sm:inline">Application</span>
            </a>
            <span class="h-5 w-px bg-line hidden sm:inline-block" aria-hidden="true"></span>
            <div class="flex items-center gap-2 min-w-0">
              <span class="h-8 w-8 rounded-md bg-brand-soft text-brand inline-flex items-center justify-center shrink-0">
                <svg lucidePalette [size]="16" />
              </span>
              <div class="min-w-0">
                <div class="font-display text-sm font-bold text-ink truncate">AEMUD Component Lab</div>
                <div class="text-[11px] text-ink-muted hidden sm:block">Prévisualisation isolée avant intégration</div>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <!-- Viewport Preview Switcher (Desktop) -->
            <div class="hidden md:inline-flex items-center rounded-md border border-line bg-subtle p-0.5" role="group" aria-label="Taille d'aperçu">
              <button
                type="button"
                (click)="viewport.set('mobile')"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border-0 cursor-pointer transition-colors"
                [class.bg-surface]="viewport() === 'mobile'"
                [class.text-ink]="viewport() === 'mobile'"
                [class.shadow-ds-sm]="viewport() === 'mobile'"
                [class.bg-transparent]="viewport() !== 'mobile'"
                [class.text-ink-muted]="viewport() !== 'mobile'"
              >
                <svg lucideSmartphone [size]="14" />
                <span>375px</span>
              </button>
              <button
                type="button"
                (click)="viewport.set('tablet')"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border-0 cursor-pointer transition-colors"
                [class.bg-surface]="viewport() === 'tablet'"
                [class.text-ink]="viewport() === 'tablet'"
                [class.shadow-ds-sm]="viewport() === 'tablet'"
                [class.bg-transparent]="viewport() !== 'tablet'"
                [class.text-ink-muted]="viewport() !== 'tablet'"
              >
                <svg lucideTablet [size]="14" />
                <span>768px</span>
              </button>
              <button
                type="button"
                (click)="viewport.set('desktop')"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold border-0 cursor-pointer transition-colors"
                [class.bg-surface]="viewport() === 'desktop'"
                [class.text-ink]="viewport() === 'desktop'"
                [class.shadow-ds-sm]="viewport() === 'desktop'"
                [class.bg-transparent]="viewport() !== 'desktop'"
                [class.text-ink-muted]="viewport() !== 'desktop'"
              >
                <svg lucideMonitor [size]="14" />
                <span>Desktop</span>
              </button>
            </div>

            <a
              routerLink="/maquette-ux"
              appUiButton
              variant="secondary"
              size="sm"
            >
              <svg lucideTrendingUp [size]="15" />
              <span class="hidden sm:inline">Maquette UX Bureau</span>
            </a>

            <!-- Theme Preview Toggle -->
            <button
              type="button"
              appUiButton
              variant="secondary"
              size="sm"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.theme() === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'"
            >
              @if (themeService.theme() === 'dark') {
                <svg lucideSun [size]="15" />
                <span class="hidden sm:inline">Clair</span>
              } @else {
                <svg lucideMoon [size]="15" />
                <span class="hidden sm:inline">Sombre</span>
              }
            </button>
          </div>
        </div>

        <!-- Category Tabs -->
        <div class="max-w-[1400px] mx-auto px-3 sm:px-6 pb-2.5">
          <app-ui-tabs
            variant="pills"
            size="sm"
            [navOnly]="true"
            [(activeTab)]="activeSection"
            ariaLabel="Sections du Design System"
          >
            @for (tab of tabs; track tab.id) {
              <app-ui-tab [id]="tab.id" [label]="tab.label" />
            }
          </app-ui-tabs>
        </div>
      </header>

      <!-- Preview Canvas -->
      <main class="py-4 sm:py-6 px-3 sm:px-6">
        <div [class]="canvasClasses()">
          @if (showSection('structure')) {
            <section class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-display text-lg @md:text-xl font-bold text-ink m-0">
                  Structure Commune de Page (Modèle Universel)
                </h2>
                <app-ui-badge variant="brand" size="sm">app-ui-page-shell</app-ui-badge>
              </div>

              <!-- Maquette vivante : Zone 0 (Shell Contextuel Section x Mandat) + Page Header Compact + Onglets 2 niveaux -->
              <div class="rounded-xl border border-dashed border-line-strong bg-subtle/30 overflow-hidden">
                <!-- Zone 0 : Simulation du Top Header Global (54px) -->
                <div class="h-[54px] px-3 @md:px-5 bg-surface border-b border-line flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="inline-flex items-center gap-1 h-8 px-2 rounded-md text-xs font-medium text-ink-muted hover:bg-subtle">
                      <svg lucideArrowLeft [size]="14" />
                      <span class="hidden @sm:inline">Retour</span>
                    </span>
                    <div class="flex items-center gap-1.5 text-xs min-w-0">
                      <span class="text-ink-muted hidden @sm:inline">Membres</span>
                      <span class="text-ink-subtle hidden @sm:inline">›</span>
                      <span class="font-semibold text-ink truncate">
                        {{ demoSpaceView() === 'stats' ? 'Statistiques' : 'Annuaire' }}
                      </span>
                    </div>
                  </div>

                  <!-- Double axe contextuel persistant en listes déroulantes : Section x Mandat -->
                  <div class="flex items-center gap-2 shrink-0">
                    <select
                      aria-label="Contexte de section global"
                      [value]="demoSectionScope()"
                      (change)="demoSectionScope.set($any($event.target).value)"
                      class="h-8 px-2.5 rounded-md border border-line bg-surface text-xs font-semibold text-ink cursor-pointer focus:outline-none focus:border-brand"
                    >
                      <option value="GLOBAL">Toutes sections</option>
                      <option value="MASCULINE">Section Masculine</option>
                      <option value="FEMININE">Section Féminine</option>
                    </select>

                    <span class="hidden @md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-line bg-surface text-xs font-semibold text-ink">
                      <svg lucideCalendarRange [size]="14" class="text-brand" />
                      <span>2025-2026</span>
                    </span>
                  </div>
                </div>

                <div class="p-3 @md:p-5">
                  <app-ui-page-shell>
                    <!-- Zone 1 : Page Header Compact (1 ligne + tooltip sous-titre + vues N1/actions) -->
                    <app-ui-page-header
                      page-header
                      variant="compact"
                      title="Répertoire des Membres"
                      subtitle="Consultez et pilotez vos adhérents par segment métier : étudiants, encaissements et alumni."
                    >
                      <ng-container title-meta>
                        <app-ui-badge variant="brand" [dot]="true">{{ filteredDemoRows().length }} membres</app-ui-badge>
                        @if (demoSectionScope() !== 'GLOBAL') {
                          <app-ui-badge variant="info" size="sm">
                            {{ demoSectionScope() === 'MASCULINE' ? 'Section Masculine' : 'Section Féminine' }}
                          </app-ui-badge>
                        }
                      </ng-container>

                      <div actions class="flex flex-wrap items-center gap-2 w-full @md:w-auto">
                        <button type="button" appUiButton variant="secondary" size="sm">Exporter</button>
                        <button type="button" appUiButton variant="primary" size="sm" class="flex-1 @md:flex-initial">
                          <svg lucidePlus [size]="15" />
                          <span>Enrôler / Réinscrire</span>
                        </button>
                      </div>
                    </app-ui-page-header>

                    <!-- Zone 2A : Onglets Niveau 1 (Vues de l'espace : Underline) -->
                    <div page-tabs class="flex flex-col gap-3">
                      <app-ui-tabs
                        variant="underline"
                        [navOnly]="true"
                        [(activeTab)]="demoSpaceView"
                        ariaLabel="Vues de l'espace Membres (Niveau 1)"
                      >
                        <app-ui-tab id="directory" label="Annuaire">
                          <ng-template appTabIcon><svg lucideUsers [size]="15" /></ng-template>
                        </app-ui-tab>
                        <app-ui-tab id="stats" label="Statistiques">
                          <ng-template appTabIcon><svg lucideTrendingUp [size]="15" /></ng-template>
                        </app-ui-tab>
                      </app-ui-tabs>

                      <!-- Zone 2B : Onglets Niveau 2 (Segmentation métier : Pills, jamais double underline) -->
                      @if (demoSpaceView() === 'directory') {
                        <app-ui-tabs
                          variant="pills"
                          size="sm"
                          [navOnly]="true"
                          [(activeTab)]="demoPageTab"
                          ariaLabel="Segments métier (Niveau 2)"
                        >
                          <app-ui-tab id="all" label="Répertoire complet" [badge]="filteredDemoRows().length" />
                          <app-ui-tab id="students" label="Étudiants Actifs" [badge]="filteredDemoRows().length" />
                          <app-ui-tab id="unpaid" label="À encaisser" [badge]="1" />
                          <app-ui-tab id="alumni" label="Réseau Alumni" [badge]="0" />
                        </app-ui-tabs>
                      }
                    </div>

                    @if (demoSpaceView() === 'stats') {
                      <!-- Zone 3 : Bandeau KPI uniforme -->
                      <div page-summary class="grid grid-cols-1 @sm:grid-cols-2 @xl:grid-cols-4 gap-3">
                        <app-ui-kpi-card
                          variant="highlight"
                          label="Total Inscrits"
                          [value]="'' + filteredDemoRows().length"
                          unit="membres"
                          subtext="Mandat 2025-2026"
                          trend="+12%"
                        >
                          <span kpi-icon class="h-8 w-8 rounded-md bg-white/15 text-gold-300 inline-flex items-center justify-center">
                            <svg lucideUsers [size]="16" />
                          </span>
                        </app-ui-kpi-card>

                        <app-ui-kpi-card
                          label="Inscriptions Validées"
                          value="2"
                          subtext="Cotisation à jour"
                          trend="67%"
                          trendTone="positive"
                        >
                          <span kpi-icon class="h-8 w-8 rounded-md bg-brand-soft text-brand inline-flex items-center justify-center">
                            <svg lucideShieldCheck [size]="16" />
                          </span>
                        </app-ui-kpi-card>

                        <app-ui-kpi-card
                          label="À encaisser"
                          value="1"
                          subtext="Relance recommandée"
                          trend="-1"
                          trendTone="negative"
                        />

                        <app-ui-kpi-card
                          label="Section active"
                          [value]="demoSectionScope() === 'GLOBAL' ? 'Global' : demoSectionScope() === 'MASCULINE' ? 'Masculine' : 'Féminine'"
                          subtext="Synchronisé avec Zone 0"
                        />
                      </div>
                    }

                    @if (demoSpaceView() === 'directory') {
                      <!-- Zone 4 : Barre d'outils uniforme -->
                      <app-ui-toolbar page-toolbar>
                        <div search class="relative">
                          <svg lucideSearch [size]="16" class="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            placeholder="Rechercher un membre..."
                            class="w-full h-10 pl-9 pr-3 rounded-md border border-line-strong bg-surface text-ink text-sm focus:outline-none focus:border-brand"
                          />
                        </div>
                        <button toolbar-actions type="button" appUiButton variant="secondary" size="sm" (click)="isDemoDrawerOpen.set(true)">
                          <svg lucideSlidersHorizontal [size]="14" />
                          <span>Filtres</span>
                        </button>
                      </app-ui-toolbar>
                    }

                    @if (demoSpaceView() === 'directory') {
                      <!-- Zone 5 : Tableau unifié (Desktop Table + Cartes Mobile + Pagination) -->
                      <app-ui-data-table
                        [items]="filteredDemoRows()"
                        [columns]="demoColumns"
                        [selectable]="true"
                        [selectedIds]="demoSelectedIds()"
                        [pagination]="{ pageIndex: 1, pageSize: 10, totalItems: filteredDemoRows().length, totalPages: 1 }"
                        itemLabel="membres"
                        (toggleRowSelect)="toggleDemoRow($event)"
                        (toggleSelectAll)="toggleAllDemoRows()"
                        (clearSelection)="demoSelectedIds.set([])"
                      >
                        <ng-template appTableCell="name" let-row>
                          <div class="flex items-center gap-2.5">
                            <app-ui-avatar [name]="row.name" size="sm" />
                            <div class="min-w-0">
                              <div class="font-display text-sm font-bold text-ink truncate">{{ row.name }}</div>
                              <div class="text-xs text-ink-muted truncate">{{ row.faculty }}</div>
                            </div>
                          </div>
                        </ng-template>
                        <ng-template appTableCell="status" let-row>
                          <app-ui-badge [variant]="row.status === 'À jour' ? 'success' : 'warning'" [dot]="true" size="sm">
                            {{ row.status }}
                          </app-ui-badge>
                        </ng-template>
                      </app-ui-data-table>
                    }
                  </app-ui-page-shell>
                </div>
              </div>

              <!-- Aperçu dédié : Variantes d'Onglets -->
              <app-ui-card padding="lg">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 class="font-display text-base @md:text-lg font-bold text-ink m-0">
                      Système d'Onglets Unifié (app-ui-tabs)
                    </h3>
                    <p class="text-xs text-ink-muted m-0 mt-0.5">
                      Navigation clavier (Flèches / Home / End), défilement horizontal sur mobile et 3 variantes.
                    </p>
                  </div>
                  <app-ui-badge variant="brand" size="sm">WCAG Tablist</app-ui-badge>
                </div>

                <div class="flex flex-col gap-5">
                  <div>
                    <div class="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                      Variante Underline (Pages multi-sections)
                    </div>
                    <app-ui-tabs variant="underline" [(activeTab)]="demoTabsUnderline">
                      <app-ui-tab id="profil" label="Profil & Identité">
                        <ng-template appTabIcon><svg lucideUsers [size]="15" /></ng-template>
                        <div class="rounded-md bg-subtle/60 border border-line p-3 text-xs text-ink-muted">
                          Contenu de l'onglet Profil — s'adapte automatiquement en Light &amp; Dark mode.
                        </div>
                      </app-ui-tab>
                      <app-ui-tab id="mandats" label="Mandats & Phases" [badge]="4">
                        <ng-template appTabIcon><svg lucideLayers [size]="15" /></ng-template>
                        <div class="rounded-md bg-subtle/60 border border-line p-3 text-xs text-ink-muted">
                          Historique des phases et inscriptions par mandat.
                        </div>
                      </app-ui-tab>
                      <app-ui-tab id="archive" label="Archives" [disabled]="true">
                        <div class="text-xs text-ink-muted">Désactivé</div>
                      </app-ui-tab>
                    </app-ui-tabs>
                  </div>

                  <div class="grid grid-cols-1 @md:grid-cols-2 gap-4 pt-4 border-t border-line">
                    <div>
                      <div class="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                        Variante Segmented
                      </div>
                      <app-ui-tabs variant="segmented" size="sm" [(activeTab)]="demoTabsSegmented" [navOnly]="true">
                        <app-ui-tab id="week" label="7 jours" />
                        <app-ui-tab id="month" label="Mandat" [badge]="148" />
                        <app-ui-tab id="all" label="Tout" />
                      </app-ui-tabs>
                    </div>
                  </div>
                </div>
              </app-ui-card>
            </section>
          }

          @if (showSection('display')) {
            <section class="flex flex-col gap-5">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-display text-lg @md:text-xl font-bold text-ink m-0">
                  Affichage Structuré (Alternatif aux Cartes)
                </h2>
                <app-ui-badge variant="brand" size="sm">Sections · Clé/Valeur · Listes · Accordéon</app-ui-badge>
              </div>

              <!-- 1. Section plate sans boîte + Description List en grille -->
              <div class="rounded-xl border border-dashed border-line-strong bg-surface/60 p-4 @md:p-5 flex flex-col gap-6">
                <app-ui-section
                  title="Identité & Coordonnées"
                  subtitle="Mise en page ouverte (surface='plain') avec liste clé/valeur et copie en 1 clic."
                  surface="plain"
                >
                  <span section-icon class="h-9 w-9 rounded-md bg-brand-soft text-brand inline-flex items-center justify-center">
                    <svg lucideUser [size]="17" />
                  </span>
                  <app-ui-badge section-meta variant="success" size="sm">Actif</app-ui-badge>
                  <button section-actions type="button" appUiButton variant="ghost" size="sm" (click)="toast.info('Édition de section')">
                    <svg lucidePencil [size]="14" />
                    <span>Modifier</span>
                  </button>

                  <app-ui-description-list layout="grid" [columns]="2">
                    <app-ui-description-item label="Nom complet" value="Fatou Diagne" />
                    <app-ui-description-item label="Matricule" value="AEM-2026-042" [mono]="true" [copyable]="true" />
                    <app-ui-description-item label="Téléphone" value="+221 77 123 45 67" [copyable]="true" />
                    <app-ui-description-item label="Établissement" value="FST — Master 2 Informatique" />
                    <app-ui-description-item label="Adresse" value="" emptyText="Non renseignée" [span]="2" />
                  </app-ui-description-list>
                </app-ui-section>

                <!-- 2. Section subtile + Description List en lignes horizontales -->
                <app-ui-section
                  title="Récapitulatif d'Adhésion (layout='rows')"
                  subtitle="Idéal pour résumés, quittances et paramètres."
                  surface="subtle"
                >
                  <app-ui-description-list layout="rows">
                    <app-ui-description-item label="Mandat" value="Mandat 2025 — 2026" />
                    <app-ui-description-item label="Frais d'inscription" value="2 000 FCFA" [mono]="true" />
                    <app-ui-description-item label="Statut">
                      <app-ui-badge variant="success" [dot]="true" size="sm">Validé</app-ui-badge>
                    </app-ui-description-item>
                  </app-ui-description-list>
                </app-ui-section>
              </div>

              <!-- 3. Liste Simple à Lignes + Callouts + Accordéon -->
              <div class="grid grid-cols-1 @lg:grid-cols-2 gap-5 items-start">
                <app-ui-section
                  title="Référentiels (app-ui-list)"
                  subtitle="Alternative légère au tableau pour Clubs, Commissions & Bourses."
                >
                  <button section-actions type="button" appUiButton variant="primary" size="sm" (click)="toast.info('Ajout rapide')">
                    <svg lucidePlus [size]="14" />
                    <span>Ajouter</span>
                  </button>

                  <app-ui-list variant="divided" [bordered]="true">
                    <app-ui-list-row title="Commission Pédagogique" subtitle="18 membres actifs" [interactive]="true" (rowClick)="toast.info('Ouverture Commission')">
                      <span row-leading class="h-8 w-8 rounded-md bg-brand-soft text-brand inline-flex items-center justify-center">
                        <svg lucideGitBranch [size]="15" />
                      </span>
                      <app-ui-badge row-meta variant="neutral" size="sm">Actif</app-ui-badge>
                      <div row-actions class="flex items-center gap-1">
                        <button type="button" appUiButton variant="ghost" size="icon" aria-label="Modifier"><svg lucidePencil [size]="14" /></button>
                        <button type="button" appUiButton variant="danger-soft" size="icon" aria-label="Supprimer"><svg lucideTrash [size]="14" /></button>
                      </div>
                    </app-ui-list-row>

                    <app-ui-list-row title="Club Informatique & Innovation" subtitle="24 membres actifs">
                      <span row-leading class="h-8 w-8 rounded-md bg-gold-50 text-gold-700 inline-flex items-center justify-center">
                        <svg lucideUsers [size]="15" />
                      </span>
                      <app-ui-badge row-meta variant="gold" size="sm">Club</app-ui-badge>
                      <div row-actions class="flex items-center gap-1">
                        <button type="button" appUiButton variant="ghost" size="icon" aria-label="Modifier"><svg lucidePencil [size]="14" /></button>
                        <button type="button" appUiButton variant="danger-soft" size="icon" aria-label="Supprimer"><svg lucideTrash [size]="14" /></button>
                      </div>
                    </app-ui-list-row>
                  </app-ui-list>
                </app-ui-section>

                <div class="flex flex-col gap-4">
                  <app-ui-section title="Accordéon & Callouts" [divided]="false">
                    <app-ui-accordion variant="separated">
                      <app-ui-accordion-item title="Section 1 : Identité" subtitle="6 champs configurés" [badge]="'Obligatoire'" [expanded]="true">
                        <button accordion-actions type="button" appUiButton variant="ghost" size="icon" aria-label="Éditer section">
                          <svg lucidePencil [size]="14" />
                        </button>
                        <div class="text-xs text-ink-muted">
                          Contenu déplié sans dépendance Bootstrap (attributs aria-expanded natifs).
                        </div>
                      </app-ui-accordion-item>
                      <app-ui-accordion-item title="Section 2 : Cursus Académique" subtitle="3 champs configurés">
                        <div class="text-xs text-ink-muted">
                          Panneau secondaire replié par défaut.
                        </div>
                      </app-ui-accordion-item>
                    </app-ui-accordion>

                    <div class="flex flex-col gap-2.5 mt-3">
                      <app-ui-callout tone="info" title="Information">
                        Bandeau sémantique unifié pour guider l'utilisateur.
                      </app-ui-callout>
                      <app-ui-callout tone="warning">
                        Vérifiez les dates de fin de phase avant validation.
                      </app-ui-callout>
                    </div>
                  </app-ui-section>
                </div>
              </div>
            </section>
          }

          @if (showSection('foundations')) {
            <section class="flex flex-col gap-3">
              <div class="flex items-baseline justify-between gap-2">
                <h2 class="font-display text-lg @md:text-xl font-bold text-ink m-0">1. Fondations : Couleurs</h2>
                <span class="text-xs text-ink-muted">Light &amp; Dark</span>
              </div>
              <div class="grid grid-cols-2 @sm:grid-cols-3 @lg:grid-cols-6 gap-3">
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-brand mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Teal 600 (Action)</div>
                  <div class="text-[11px] font-mono text-ink-muted">#1F7575</div>
                </app-ui-card>
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-teal-900 mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Teal 900 (Cockpit)</div>
                  <div class="text-[11px] font-mono text-ink-muted">#0C2E2E</div>
                </app-ui-card>
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-gold mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Warm Gold 500</div>
                  <div class="text-[11px] font-mono text-ink-muted">#D09C0A</div>
                </app-ui-card>
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-success-500 mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Success</div>
                  <div class="text-[11px] font-mono text-ink-muted">#16A34A</div>
                </app-ui-card>
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-warning-500 mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Warning</div>
                  <div class="text-[11px] font-mono text-ink-muted">#D97706</div>
                </app-ui-card>
                <app-ui-card padding="sm">
                  <div class="h-11 rounded-md bg-danger-500 mb-2"></div>
                  <div class="text-xs font-semibold text-ink truncate">Danger</div>
                  <div class="text-[11px] font-mono text-ink-muted">#DC2626</div>
                </app-ui-card>
              </div>
            </section>
          }

          @if (showSection('atoms')) {
            <section class="grid grid-cols-1 @lg:grid-cols-2 gap-4">
              <app-ui-card>
                <h3 class="font-display text-base @md:text-lg font-bold text-ink m-0 mb-3">2. Boutons &amp; Champs</h3>
                <div class="grid grid-cols-2 @sm:flex @sm:flex-wrap gap-2">
                  <button type="button" appUiButton variant="primary">Principal</button>
                  <button type="button" appUiButton variant="secondary">Secondaire</button>
                  <button type="button" appUiButton variant="accent">Mandat / Or</button>
                  <button type="button" appUiButton variant="ghost">Ghost</button>
                  <button type="button" appUiButton variant="danger-soft">Danger Soft</button>
                  <button type="button" appUiButton variant="danger">Supprimer</button>
                </div>

                <div class="mt-3">
                  <button
                    type="button"
                    appUiButton
                    variant="primary"
                    [fullWidth]="true"
                    class="@sm:w-auto"
                    [loading]="isSimulatingLoad()"
                    (click)="simulateLoad()"
                  >
                    {{ isSimulatingLoad() ? 'Chargement...' : 'Simuler Loading' }}
                  </button>
                </div>

                <div class="mt-4 pt-4 border-t border-line flex flex-col gap-4">
                  <div class="grid grid-cols-1 @sm:grid-cols-2 gap-3">
                    <app-ui-form-field
                      label="Nom complet"
                      htmlFor="lab-name"
                      hint="Directive [appUiControl] + label fixe"
                      badge="Personnalisé"
                      [required]="true"
                    >
                      <input
                        id="lab-name"
                        appUiControl
                        type="text"
                        placeholder="Ex. Moussa Diop"
                      />
                    </app-ui-form-field>
                    <app-ui-form-field label="Montant" htmlFor="lab-amount" error="Minimum 500 FCFA" [required]="true">
                      <input
                        id="lab-amount"
                        appUiControl
                        state="invalid"
                        type="number"
                        value="250"
                        class="font-mono"
                      />
                    </app-ui-form-field>
                  </div>

                  <app-ui-switch
                    [(checked)]="demoSwitch"
                    surface="bordered"
                    label="Adhésion étudiant actif"
                    description="Active les sections académiques et bourses"
                  />

                  <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2.5">
                    <app-ui-choice-card
                      title="Étudiant actif"
                      description="Parcours académique UCAD"
                      [selected]="demoProfileChoice() === 'student'"
                      (selectedChange)="demoProfileChoice.set('student')"
                    >
                      <svg choice-icon lucideUsers [size]="16" />
                    </app-ui-choice-card>
                    <app-ui-choice-card
                      title="Alumni / Diplômé"
                      description="Réseau professionnel"
                      [selected]="demoProfileChoice() === 'alumni'"
                      (selectedChange)="demoProfileChoice.set('alumni')"
                    >
                      <svg choice-icon lucideUser [size]="16" />
                    </app-ui-choice-card>
                  </div>

                  <app-ui-stepper
                    [steps]="demoStepperSteps"
                    [(currentIndex)]="demoStepIndex"
                  />
                </div>
              </app-ui-card>

              <app-ui-card>
                <h3 class="font-display text-base @md:text-lg font-bold text-ink m-0 mb-3">3. Badges, Avatars &amp; Chiffres</h3>
                <div class="flex flex-wrap items-center gap-2 mb-4">
                  <app-ui-badge variant="brand" [dot]="true">Membre actif</app-ui-badge>
                  <app-ui-badge variant="gold" [dot]="true">Mandat 2025-2026</app-ui-badge>
                  <app-ui-badge variant="success">Payé</app-ui-badge>
                  <app-ui-badge variant="warning">Partiel</app-ui-badge>
                  <app-ui-badge variant="danger">En retard</app-ui-badge>
                  <app-ui-badge variant="info">À venir</app-ui-badge>
                  <app-ui-badge variant="neutral">Archivé</app-ui-badge>
                </div>

                <div class="flex flex-col @sm:flex-row @sm:items-center @sm:justify-between gap-3 p-3.5 rounded-md border border-line bg-subtle/40 mb-4">
                  <div class="flex items-center gap-2.5">
                    <app-ui-avatar name="Boubacar Diallo" size="sm" status="online" />
                    <app-ui-avatar name="Aminata Ndiaye" size="md" status="online" />
                    <app-ui-avatar name="Moussa Sow" size="lg" status="busy" />
                  </div>
                  <div class="@sm:text-right">
                    <div class="text-xs text-ink-muted">Effectif (tabular-nums)</div>
                    <div class="font-mono text-lg @sm:text-xl font-bold tabular-nums text-ink">1 450 membres</div>
                  </div>
                </div>

                <div class="p-3 rounded-md bg-subtle flex items-center justify-between gap-2 text-sm">
                  <span class="inline-flex items-center gap-2 text-ink min-w-0">
                    <svg lucideTrendingUp [size]="16" class="text-success-500 shrink-0" />
                    <span class="truncate">Taux de réinscription</span>
                  </span>
                  <span class="font-mono font-bold tabular-nums text-success-700 dark:text-emerald-300 shrink-0">+14.2%</span>
                </div>
              </app-ui-card>
            </section>
          }

          @if (showSection('feedback')) {
            <section class="flex flex-col gap-4">
              <app-ui-card>
                <div class="flex flex-col @md:flex-row @md:items-center @md:justify-between gap-3">
                  <div>
                    <h3 class="font-display text-base @md:text-lg font-bold text-ink m-0">4. Notifications Toast (ngx-sonner) &amp; Dialog</h3>
                    <p class="text-xs text-ink-muted mt-1 mb-0">Modale centrée sur desktop, Bottom Sheet tactile sur mobile.</p>
                  </div>
                  <div class="grid grid-cols-2 @sm:flex flex-wrap gap-2">
                    <button type="button" appUiButton variant="primary" size="sm" (click)="openDemoDialog()">
                      <svg lucidePlus [size]="14" />
                      <span>Modale / Sheet</span>
                    </button>
                    <button type="button" appUiButton variant="secondary" size="sm" (click)="isDemoDrawerOpen.set(true)">
                      <svg lucideSlidersHorizontal [size]="14" />
                      <span>Tiroir Drawer</span>
                    </button>
                    <button type="button" appUiButton variant="secondary" size="sm" (click)="toast.success('Membre enregistré avec succès')">
                      Succès
                    </button>
                    <button type="button" appUiButton variant="secondary" size="sm" (click)="toast.warning('Mandat arrivant à échéance')">
                      Alerte
                    </button>
                    <button type="button" appUiButton variant="secondary" size="sm" (click)="toast.error('Impossible de joindre le serveur')">
                      Erreur
                    </button>
                  </div>
                </div>
              </app-ui-card>

              <div class="grid grid-cols-1 @md:grid-cols-3 gap-4">
                <app-ui-skeleton variant="kpi" />
                <app-ui-empty-state
                  title="Aucun membre trouvé"
                  description="Aucun dossier ne correspond aux filtres sélectionnés."
                >
                  <button actions type="button" appUiButton variant="primary" size="sm">
                    Ajouter un membre
                  </button>
                </app-ui-empty-state>
                <app-ui-error-state
                  message="Le serveur n'a pas répondu dans les délais."
                  (retry)="toast.info('Nouvelle tentative lancée...')"
                />
              </div>
            </section>
          }

          @if (showSection('patterns')) {
            <section class="grid grid-cols-1 @lg:grid-cols-3 gap-4">
              <app-ui-card variant="highlight">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-xs font-semibold uppercase tracking-wider text-teal-200">Mandat en cours</span>
                  <app-ui-badge variant="gold" size="sm">Actif</app-ui-badge>
                </div>
                <div class="font-display text-2xl font-bold text-white mb-1">2025 — 2026</div>
                <p class="text-sm text-teal-100/80 m-0 mb-4">
                  Prototype de carte KPI / Bannière avant intégration dans Mandats &amp; Membres.
                </p>
                <button type="button" appUiButton variant="accent" size="sm" class="w-full @sm:w-auto" (click)="toast.info('Aperçu validé')">
                  <svg lucideSend [size]="14" />
                  <span>Action rapide</span>
                </button>
              </app-ui-card>

              <app-ui-card [interactive]="true" class="@lg:col-span-2">
                <div class="flex flex-col @sm:flex-row @sm:items-center @sm:justify-between gap-2 mb-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <app-ui-avatar name="Fatou Diagne" size="md" status="online" />
                    <div class="min-w-0">
                      <div class="font-display font-bold text-base text-ink truncate">Fatou Diagne</div>
                      <div class="text-xs text-ink-muted truncate">Master 2 Info • +221 77 123 45 67</div>
                    </div>
                  </div>
                  <app-ui-badge variant="success" [dot]="true" class="self-start @sm:self-auto">À jour</app-ui-badge>
                </div>
                <div class="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span class="truncate">Carte Membre Mobile (remplacement tableau)</span>
                  <span class="font-mono font-semibold text-brand shrink-0">Détail →</span>
                </div>
              </app-ui-card>
            </section>
          }
        </div>
      </main>

      <app-ui-drawer
        [open]="isDemoDrawerOpen()"
        title="Tiroir de Filtres"
        subtitle="Glisse à droite sur desktop, Bottom Sheet sur mobile."
        (closed)="isDemoDrawerOpen.set(false)"
      >
        <div class="flex flex-col gap-3">
          <app-ui-form-field label="Recherche" htmlFor="drawer-search">
            <input id="drawer-search" appUiControl type="search" placeholder="Nom, téléphone..." />
          </app-ui-form-field>
          <app-ui-switch [(checked)]="demoSwitch" surface="bordered" label="Membres actifs uniquement" />
        </div>
        <ng-container drawer-footer>
          <button type="button" appUiButton variant="secondary" size="sm" (click)="isDemoDrawerOpen.set(false)">
            Fermer
          </button>
          <button type="button" appUiButton variant="primary" size="sm" (click)="isDemoDrawerOpen.set(false)">
            Appliquer
          </button>
        </ng-container>
      </app-ui-drawer>
    </div>
  `,
})
export class  DesignSystemShowcaseComponent {
  readonly themeService = inject(ThemeService);
  readonly toast = inject(ToastService);
  private readonly dialogService = inject(UiDialogService);

  readonly isSimulatingLoad = signal(false);
  readonly viewport = signal<PreviewViewport>('desktop');
  readonly activeSection = signal<string>('all');
  readonly demoSectionScope = signal<'GLOBAL' | 'MASCULINE' | 'FEMININE'>('GLOBAL');
  readonly demoSpaceView = signal<string>('directory');
  readonly demoPageTab = signal<string>('all');
  readonly demoTabsUnderline = signal<string>('profil');
  readonly demoTabsSegmented = signal<string>('month');
  readonly demoSelectedIds = signal<string[]>([]);
  readonly demoSwitch = signal<boolean>(true);
  readonly demoProfileChoice = signal<'student' | 'alumni'>('student');
  readonly demoStepIndex = signal<number>(1);
  readonly isDemoDrawerOpen = signal<boolean>(false);

  readonly demoStepperSteps: UiStepperStep[] = [
    { id: 'identite', label: 'Identité' },
    { id: 'contact', label: 'Contact' },
    { id: 'academique', label: 'Parcours' },
    { id: 'recap', label: 'Validation' },
  ];

  readonly demoColumns: UiTableColumn[] = [
    { key: 'name', label: 'Membre', sortable: true },
    { key: 'phone', label: 'Téléphone' },
    { key: 'status', label: 'Statut' },
  ];

  readonly demoRows = [
    { id: '1', name: 'Fatou Diagne', section: 'FEMININE' as const, faculty: 'Master 2 Info • UCAD', phone: '+221 77 123 45 67', status: 'À jour' },
    { id: '2', name: 'Ibrahima Fall', section: 'MASCULINE' as const, faculty: 'Licence 3 Droit • UCAD', phone: '+221 78 456 12 89', status: 'Partiel' },
    { id: '3', name: 'Awa Ndiaye', section: 'FEMININE' as const, faculty: 'Licence 2 Médecine • UCAD', phone: '+221 76 987 65 43', status: 'À jour' },
  ];

  readonly filteredDemoRows = computed(() => {
    const sec = this.demoSectionScope();
    if (sec === 'GLOBAL') return this.demoRows;
    return this.demoRows.filter(row => row.section === sec);
  });

  toggleDemoRow(id: string): void {
    this.demoSelectedIds.update(ids =>
      ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
    );
  }

  toggleAllDemoRows(): void {
    const all = this.demoRows.map(r => r.id);
    this.demoSelectedIds.update(ids => (ids.length === all.length ? [] : all));
  }

  readonly demoBreadcrumbs: UiBreadcrumbItem[] = [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Gestion' },
    { label: 'Membres' },
  ];

  readonly tabs: { id: ShowcaseSection; label: string }[] = [
    { id: 'all', label: 'Tout voir' },
    { id: 'structure', label: 'Structure de Page' },
    { id: 'display', label: 'Affichage Structuré' },
    { id: 'foundations', label: 'Fondations' },
    { id: 'atoms', label: 'Atomes & Forms' },
    { id: 'feedback', label: 'États & Feedback' },
    { id: 'patterns', label: 'Prototypes Métier' },
  ];

  protected readonly canvasClasses = computed(() => {
    const base = '@container mx-auto flex flex-col gap-6 transition-all duration-200';
    if (this.viewport() === 'mobile') {
      return `${base} max-w-[375px] rounded-xl border-2 border-line-strong bg-canvas p-3.5 shadow-ds-lg`;
    }
    if (this.viewport() === 'tablet') {
      return `${base} max-w-[768px] rounded-xl border border-line-strong bg-canvas p-5 shadow-ds-md`;
    }
    return `${base} max-w-[1360px]`;
  });

  showSection(section: Exclude<ShowcaseSection, 'all'>): boolean {
    return this.activeSection() === 'all' || this.activeSection() === section;
  }

  simulateLoad(): void {
    this.isSimulatingLoad.set(true);
    setTimeout(() => this.isSimulatingLoad.set(false), 1400);
  }

  openDemoDialog(): void {
    this.dialogService.open(DesignSystemDemoDialogComponent, {
      size: 'md',
      data: {
        message:
          'Redimensionnez la fenêtre sous 768px pour voir cette modale se transformer automatiquement en Bottom Sheet tactile !',
      },
    });
  }
}
