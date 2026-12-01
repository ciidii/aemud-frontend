import {DecimalPipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideAward,
  LucideBanknote,
  LucideBriefcase,
  LucideCalendar,
  LucideCheckCircle2,
  LucideChevronDown,
  LucideClock,
  LucideGitBranch,
  LucideGraduationCap,
  LucideHome,
  LucideMenu,
  LucideMonitor,
  LucideMoon,
  LucidePalette,
  LucideRefreshCw,
  LucideSave,
  LucideSearch,
  LucideShield,
  LucideSmartphone,
  LucideSparkles,
  LucideSun,
  LucideTablet,
  LucideUserCheck,
  LucideUserPlus,
  LucideUsers,
} from '@lucide/angular';
import {ThemeService} from '../../../core/services/theme.service';
import {ToastService} from '../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiButtonDirective,
  UiCalloutComponent,
  UiCardComponent,
  UiChoiceCardComponent,
  UiControlDirective,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiEmptyStateComponent,
  UiFormFieldComponent,
  UiKpiCardComponent,
  UiListComponent,
  UiListRowComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiStepperComponent,
  UiStepperStep,
  UiTabComponent,
  UiTabsComponent,
} from '../../ui';
import {
  BureauRolePreset,
  INITIAL_PENDING_FEES,
  KNOWN_MEMBERS_DB,
  KnownMemberCandidate,
  MaquetteScreen,
  MaquetteViewport,
  MOCK_MANDATES,
  MockMandateContext,
  PendingFeeMember,
  QuickActionCard,
  ROLE_PRESETS,
  RoleProfileMeta,
  SectionFilter,
} from './bureau-ux-maquette.data';

/**
 * Maquette interactive de la nouvelle expérience utilisateur Bureau AEMUD.
 * Accessible sans authentification sur `/maquette-ux` pour validation ergonomique
 * avant généralisation sur les écrans métier.
 */
@Component({
  selector: 'app-bureau-ux-maquette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    RouterLink,
    LucideArrowLeft,
    LucideArrowRight,
    LucideAward,
    LucideBanknote,
    LucideBriefcase,
    LucideCalendar,
    LucideCheckCircle2,
    LucideChevronDown,
    LucideClock,
    LucideGitBranch,
    LucideGraduationCap,
    LucideHome,
    LucideMenu,
    LucideMonitor,
    LucideMoon,
    LucidePalette,
    LucideRefreshCw,
    LucideSave,
    LucideSearch,
    LucideShield,
    LucideSmartphone,
    LucideSparkles,
    LucideSun,
    LucideTablet,
    LucideUserCheck,
    LucideUserPlus,
    LucideUsers,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    UiCardComponent,
    UiChoiceCardComponent,
    UiControlDirective,
    UiDescriptionItemComponent,
    UiDescriptionListComponent,
    UiEmptyStateComponent,
    UiFormFieldComponent,
    UiKpiCardComponent,
    UiListComponent,
    UiListRowComponent,
    UiPageHeaderComponent,
    UiPageShellComponent,
    UiSectionComponent,
    UiStepperComponent,
    UiTabComponent,
    UiTabsComponent,
  ],
  templateUrl: './bureau-ux-maquette.component.html',
})
export class BureauUxMaquetteComponent {
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);

  readonly rolePresets = ROLE_PRESETS;
  readonly mockMandates = MOCK_MANDATES;

  readonly viewport = signal<MaquetteViewport>('desktop');
  readonly activeScreen = signal<MaquetteScreen>('accueil');
  readonly selectedRole = signal<BureauRolePreset>('DIRECTION_CENTRALE');
  readonly sectionFilter = signal<SectionFilter>('GLOBAL');
  readonly selectedMandateId = signal<string>('mandat-2025-2026');
  readonly isMandateMenuOpen = signal(false);

  // État interactif Écran 1 : file d'encaissements & objectifs
  readonly pendingFees = signal<PendingFeeMember[]>([...INITIAL_PENDING_FEES]);
  readonly collectedCount = signal(186);
  readonly collectedAmountFcfa = signal(412000);
  readonly reregisteredIds = signal<string[]>([]);

  // État interactif Écran 3 : recherche anti-doublon & brouillon
  readonly searchQuery = signal('Moussa');
  readonly selectedDraftProfile = signal<'STUDENT' | 'ALUMNI'>('STUDENT');
  readonly enrollmentStep = signal(0);
  readonly draftTimestamp = signal('15:24');

  readonly enrollmentSteps: readonly UiStepperStep[] = [
    {id: 'identity', label: 'Identité & Tél.', description: 'Nom, section, WhatsApp'},
    {id: 'academic', label: 'Parcours UCAD', description: 'Faculté ou Alumni'},
    {id: 'engagement', label: 'Clubs & Validation', description: 'Cotisation du mandat'},
  ];

  readonly activeRoleMeta = computed<RoleProfileMeta>(
    () => ROLE_PRESETS.find(r => r.id === this.selectedRole()) ?? ROLE_PRESETS[0]
  );

  readonly activeScope = computed<SectionFilter>(() => {
    const role = this.activeRoleMeta();
    return role.canSwitchSection ? this.sectionFilter() : 'MASCULINE';
  });

  readonly activeMandate = computed<MockMandateContext>(
    () => MOCK_MANDATES.find(m => m.id === this.selectedMandateId()) ?? MOCK_MANDATES[0]
  );

  readonly previewFrameClass = computed(() => {
    switch (this.viewport()) {
      case 'mobile':
        return 'max-w-[392px] mx-auto border-2 border-line-strong rounded-2xl shadow-ds-lg overflow-hidden';
      case 'tablet':
        return 'max-w-[820px] mx-auto border border-line-strong rounded-xl shadow-ds-md overflow-hidden';
      case 'desktop':
      default:
        return 'max-w-[1380px] mx-auto border border-line rounded-xl shadow-ds-sm overflow-hidden';
    }
  });

  readonly filteredPendingFees = computed(() => {
    const scope = this.activeScope();
    const list = this.pendingFees();
    if (scope === 'GLOBAL') return list;
    return list.filter(item => item.section === scope);
  });

  readonly quickActionCards = computed<QuickActionCard[]>(() => {
    const role = this.activeRoleMeta();
    const cards: QuickActionCard[] = [];

    if (role.canCreateMember) {
      cards.push({
        id: 'enrol',
        title: 'Enrôler ou Réinscrire',
        subtitle: 'Vérifier si l’étudiant existe avant saisie pour éviter les doublons.',
        badge: 'Anti-doublon',
        badgeVariant: 'brand',
        iconName: 'user-plus',
        targetScreen: 'enrolement',
        featured: true,
      });
    }

    if (role.canCollectFees) {
      const count = this.filteredPendingFees().length;
      cards.push({
        id: 'collect',
        title: 'Encaisser les adhésions',
        subtitle: 'Valider rapidement les paiements en attente sur le mandat.',
        badge: count > 0 ? `${count} en attente` : 'À jour',
        badgeVariant: count > 0 ? 'warning' : 'success',
        iconName: 'banknote',
        targetScreen: 'accueil',
      });
    }

    cards.push({
      id: 'directory',
      title: 'Répertoire des Membres',
      subtitle: 'Consulter les fiches adhérents filtrées par segment métier.',
      badge: 'Annuaire',
      badgeVariant: 'neutral',
      iconName: 'users',
      targetScreen: 'navigation',
    });

    cards.push({
      id: 'org',
      title: 'Clubs & Commissions',
      subtitle: 'Suivre l’affectation et les responsables de structures.',
      badge: 'Vie associative',
      badgeVariant: 'info',
      iconName: 'git-branch',
      targetScreen: 'navigation',
    });

    if (role.canAccessMandates) {
      cards.push({
        id: 'mandate',
        title: 'Mandat & Phases',
        subtitle: 'Piloter le calendrier, les campagnes et la passation.',
        badge: 'Gouvernance',
        badgeVariant: 'gold',
        iconName: 'award',
        targetScreen: 'navigation',
      });
    }

    if (role.canManageUsers) {
      cards.push({
        id: 'iam',
        title: 'Membres du Bureau & Accès',
        subtitle: 'Attribuer rôles, permissions et cloisonnement de section.',
        badge: 'Admin',
        badgeVariant: 'neutral',
        iconName: 'shield',
        targetScreen: 'navigation',
      });
    }

    return cards;
  });

  readonly topBreadcrumbLabel = computed(() => {
    switch (this.activeScreen()) {
      case 'accueil':
        return 'Accueil Bureau';
      case 'navigation':
        return 'Membres / Moussa Fall';
      case 'enrolement':
        return 'Membres / Enrôlement & Réinscription';
    }
  });

  readonly matchedMembers = computed<KnownMemberCandidate[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    const reregistered = this.reregisteredIds();
    return KNOWN_MEMBERS_DB.filter(
      m =>
        m.fullName.toLowerCase().includes(q) ||
        m.matricule.toLowerCase().includes(q) ||
        m.phone.includes(q.replace(/\s+/g, ''))
    ).map(m => ({
      ...m,
      alreadyRegisteredCurrentMandate: m.alreadyRegisteredCurrentMandate || reregistered.includes(m.id),
    }));
  });

  readonly activeAdherentsCount = computed(() => {
    const base = this.collectedCount();
    return this.activeScope() === 'GLOBAL' ? base : Math.round(base / 2);
  });

  readonly targetAdherentsCount = computed(() => (this.activeScope() === 'GLOBAL' ? 240 : 120));

  readonly targetProgressPct = computed(() =>
    Math.min(100, Math.round((this.activeAdherentsCount() / this.targetAdherentsCount()) * 100))
  );

  onScreenChange(next: string): void {
    if (next === 'accueil' || next === 'navigation' || next === 'enrolement') {
      this.activeScreen.set(next);
    }
  }

  selectRolePreset(roleId: BureauRolePreset): void {
    this.selectedRole.set(roleId);
    if (roleId === 'SECRETAIRE_SECTION') {
      this.sectionFilter.set('MASCULINE');
    } else {
      this.sectionFilter.set('GLOBAL');
    }
  }

  selectMandate(id: string): void {
    this.selectedMandateId.set(id);
    this.isMandateMenuOpen.set(false);
    const chosen = this.activeMandate();
    this.toastService.info(`Contexte basculé sur ${chosen.nom}`);
  }

  collectFee(item: PendingFeeMember): void {
    this.pendingFees.update(list => list.filter(entry => entry.id !== item.id));
    this.collectedCount.update(c => c + 1);
    this.collectedAmountFcfa.update(a => a + item.amountFcfa);
    this.toastService.success(`${item.fullName} encaissé (${item.amountFcfa} FCFA) et activé.`);
  }

  resetDemoQueue(): void {
    this.pendingFees.set([...INITIAL_PENDING_FEES]);
    this.collectedCount.set(186);
    this.collectedAmountFcfa.set(412000);
    this.reregisteredIds.set([]);
    this.toastService.info('Jeu de démonstration réinitialisé.');
  }

  reregisterCandidate(candidate: KnownMemberCandidate): void {
    this.reregisteredIds.update(ids => [...ids, candidate.id]);
    this.collectedCount.update(c => c + 1);
    this.toastService.success(
      `${candidate.fullName} réinscrit sur ${this.activeMandate().nom} sans ressaisie d’identité.`
    );
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.searchQuery.set(input?.value ?? '');
  }

  applyQuickSearchSample(value: string): void {
    this.searchQuery.set(value);
  }

  touchDraft(): void {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.draftTimestamp.set(`${hh}:${mm}`);
    this.toastService.info('Brouillon local sauvegardé automatiquement.');
  }
}
