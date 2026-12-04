import {SessionService} from '../../core/services/session.service';

export type AppNavItemId =
  | 'home'
  | 'members'
  | 'enroll'
  | 'mandates'
  | 'organisation'
  | 'users'
  | 'configurations';

export type AppNavGroupId = 'gestion' | 'administration';

export interface AppNavItem {
  id: AppNavItemId;
  group: AppNavGroupId;
  label: string;
  compactLabel: string;
  tabletLabel?: string;
  route: string;
  isVisible: (session: NavPermissionReader) => boolean;
}

export interface AppNavGroup {
  id: AppNavGroupId;
  title: string;
  items: AppNavItem[];
}

export type NavPermissionReader = Pick<
  SessionService,
  | 'canAccessMembers'
  | 'canCreateMember'
  | 'canAccessMandates'
  | 'canAccessOrganisation'
  | 'canManageUsers'
  | 'canManageRoles'
  | 'canAccessConfigurations'
>;

export const APP_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: 'home',
    group: 'gestion',
    label: 'Accueil',
    compactLabel: 'Accueil',
    route: '/accueil',
    isVisible: () => true,
  },
  {
    id: 'members',
    group: 'gestion',
    label: 'Membres',
    compactLabel: 'Membres',
    route: '/members',
    isVisible: (session) => session.canAccessMembers(),
  },
  {
    id: 'enroll',
    group: 'gestion',
    label: 'Enrôlement',
    compactLabel: 'Enrôler',
    tabletLabel: 'Enrôlement',
    route: '/members/register-form',
    isVisible: (session) => !session.canAccessMembers() && session.canCreateMember(),
  },
  {
    id: 'mandates',
    group: 'gestion',
    label: 'Mandats',
    compactLabel: 'Mandats',
    route: '/mandats',
    isVisible: (session) => session.canAccessMandates(),
  },
  {
    id: 'organisation',
    group: 'gestion',
    label: 'Organisation',
    compactLabel: 'Organisation',
    route: '/organisation',
    isVisible: (session) => session.canAccessOrganisation(),
  },
  {
    id: 'users',
    group: 'administration',
    label: 'Utilisateurs & Accès',
    compactLabel: 'Accès',
    tabletLabel: 'Utilisateurs',
    route: '/users',
    isVisible: (session) => session.canManageUsers() || session.canManageRoles(),
  },
  {
    id: 'configurations',
    group: 'administration',
    label: 'Paramétrage',
    compactLabel: 'Paramétrage',
    route: '/configurations',
    isVisible: (session) => session.canAccessConfigurations(),
  },
];

const NAV_GROUP_TITLES: Record<AppNavGroupId, string> = {
  gestion: 'Gestion',
  administration: 'Administration',
};

/**
 * Returns the flat ordered list of navigation links permitted for the current session.
 */
export function getVisibleNavItems(session: NavPermissionReader): AppNavItem[] {
  return APP_NAV_ITEMS.filter((item) => item.isVisible(session));
}

/**
 * Returns the primary navigation links ('gestion' group only, max 4) for the mobile/tablet bottom bar;
 * administration links remain accessible via the drawer triggered by 'Plus'.
 */
export function getPrimaryBottomNavItems(session: NavPermissionReader): AppNavItem[] {
  return getVisibleNavItems(session).filter((item) => item.group === 'gestion');
}

/**
 * Groups visible navigation links into sidebar sections ('Gestion', 'Administration').
 */
export function getVisibleNavGroups(session: NavPermissionReader): AppNavGroup[] {
  const visible = getVisibleNavItems(session);
  const groupOrder: AppNavGroupId[] = ['gestion', 'administration'];
  return groupOrder
    .map((id) => ({
      id,
      title: NAV_GROUP_TITLES[id],
      items: visible.filter((item) => item.group === id),
    }))
    .filter((group) => group.items.length > 0);
}
