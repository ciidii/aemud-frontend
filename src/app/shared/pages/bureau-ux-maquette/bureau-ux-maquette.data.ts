import {UiBadgeVariant} from '../../ui';

export type MaquetteViewport = 'desktop' | 'tablet' | 'mobile';
export type MaquetteScreen = 'accueil' | 'navigation' | 'enrolement';
export type BureauRolePreset = 'DIRECTION_CENTRALE' | 'SECRETAIRE_SECTION' | 'TRESORERIE';
export type SectionFilter = 'GLOBAL' | 'MASCULINE' | 'FEMININE';

export interface RoleProfileMeta {
  id: BureauRolePreset;
  label: string;
  userTitle: string;
  sectionBadge: string;
  canSwitchSection: boolean;
  canAccessMandates: boolean;
  canManageUsers: boolean;
  canCreateMember: boolean;
  canCollectFees: boolean;
}

export interface MockMandateContext {
  id: string;
  nom: string;
  statusLabel: string;
  isCurrent: boolean;
  activePhase: string;
  phaseDeadlineLabel: string;
  daysLeft: number;
  campaignOpen: boolean;
}

export interface QuickActionCard {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  badgeVariant?: UiBadgeVariant;
  iconName: 'user-plus' | 'banknote' | 'users' | 'git-branch' | 'award' | 'shield';
  targetScreen: MaquetteScreen;
  featured?: boolean;
}

export interface PendingFeeMember {
  id: string;
  fullName: string;
  matricule: string;
  section: 'MASCULINE' | 'FEMININE';
  category: 'Nouvelle inscription' | 'Réinscription';
  amountFcfa: number;
  phone: string;
  faculty: string;
}

export interface KnownMemberCandidate {
  id: string;
  fullName: string;
  matricule: string;
  phone: string;
  section: 'MASCULINE' | 'FEMININE';
  lastMandate: string;
  academicSummary: string;
  alreadyRegisteredCurrentMandate: boolean;
}

export const ROLE_PRESETS: readonly RoleProfileMeta[] = [
  {
    id: 'DIRECTION_CENTRALE',
    label: 'Direction Centrale',
    userTitle: 'Président · Bureau Exécutif',
    sectionBadge: 'Vue Globale',
    canSwitchSection: true,
    canAccessMandates: true,
    canManageUsers: true,
    canCreateMember: true,
    canCollectFees: true,
  },
  {
    id: 'SECRETAIRE_SECTION',
    label: 'Secrétaire Section',
    userTitle: 'Secrétaire Général · Masculine',
    sectionBadge: 'Section Masculine',
    canSwitchSection: false,
    canAccessMandates: false,
    canManageUsers: false,
    canCreateMember: true,
    canCollectFees: false,
  },
  {
    id: 'TRESORERIE',
    label: 'Trésorerie',
    userTitle: 'Trésorier · Commission Finances',
    sectionBadge: 'Vue Globale',
    canSwitchSection: true,
    canAccessMandates: false,
    canManageUsers: false,
    canCreateMember: false,
    canCollectFees: true,
  },
];

export const MOCK_MANDATES: readonly MockMandateContext[] = [
  {
    id: 'mandat-2025-2026',
    nom: 'Mandat 2025–2026',
    statusLabel: 'Actif',
    isCurrent: true,
    activePhase: 'Phase 2 · Recensement & Réinscriptions',
    phaseDeadlineLabel: 'Clôture dans 6 jours (15 déc.)',
    daysLeft: 6,
    campaignOpen: true,
  },
  {
    id: 'mandat-2024-2025',
    nom: 'Mandat 2024–2025',
    statusLabel: 'Clôturé',
    isCurrent: false,
    activePhase: 'Archives · Passation effectuée',
    phaseDeadlineLabel: 'Lecture seule historique',
    daysLeft: 0,
    campaignOpen: false,
  },
];

export const INITIAL_PENDING_FEES: readonly PendingFeeMember[] = [
  {
    id: 'm-1',
    fullName: 'Moussa Fall',
    matricule: 'AEMUD-2024-0142',
    section: 'MASCULINE',
    category: 'Réinscription',
    amountFcfa: 2000,
    phone: '77 412 88 90',
    faculty: 'FST · Licence 3 Informatique',
  },
  {
    id: 'm-2',
    fullName: 'Aïssatou Diop',
    matricule: 'AEMUD-2025-0298',
    section: 'FEMININE',
    category: 'Nouvelle inscription',
    amountFcfa: 2500,
    phone: '78 521 14 03',
    faculty: 'FMPO · 2e année Médecine',
  },
  {
    id: 'm-3',
    fullName: 'Cheikh Tidiane Ndiaye',
    matricule: 'AEMUD-2023-0087',
    section: 'MASCULINE',
    category: 'Réinscription',
    amountFcfa: 2000,
    phone: '76 309 45 12',
    faculty: 'FASEG · Master 1 Finance',
  },
  {
    id: 'm-4',
    fullName: 'Fatou Bâ',
    matricule: 'AEMUD-2025-0311',
    section: 'FEMININE',
    category: 'Nouvelle inscription',
    amountFcfa: 2500,
    phone: '77 890 11 24',
    faculty: 'ESP · Génie Civil',
  },
];

export const KNOWN_MEMBERS_DB: readonly KnownMemberCandidate[] = [
  {
    id: 'k-1',
    fullName: 'Moussa Fall',
    matricule: 'AEMUD-2024-0142',
    phone: '774128890',
    section: 'MASCULINE',
    lastMandate: 'Mandat 2024–2025',
    academicSummary: 'FST · Licence 3 Informatique · Bourse nationale',
    alreadyRegisteredCurrentMandate: false,
  },
  {
    id: 'k-2',
    fullName: 'Mariama Sarr',
    matricule: 'AEMUD-2023-0054',
    phone: '781145520',
    section: 'FEMININE',
    lastMandate: 'Mandat 2024–2025',
    academicSummary: 'FSJP · Master 2 Droit des Affaires · Commission Culturelle',
    alreadyRegisteredCurrentMandate: false,
  },
  {
    id: 'k-3',
    fullName: 'Ibrahima Diallo',
    matricule: 'AEMUD-2025-0201',
    phone: '772009911',
    section: 'MASCULINE',
    lastMandate: 'Mandat 2025–2026',
    academicSummary: 'ESP · DUT Télécoms · À jour sur ce mandat',
    alreadyRegisteredCurrentMandate: true,
  },
];
