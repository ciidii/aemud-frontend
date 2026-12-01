import {SectionScope} from '../../../core/models/user.model';
import {UiBadgeVariant} from '../../../shared/ui';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  SECRETAIRE_GENERAL: 'Secrétaire Général',
  ADMIN: 'Amir / Administrateur',
  RESPONSABLE_STRUCTURE: 'Responsable de structure',
  OPERATEUR_SAISIE: 'Opérateur de saisie',
  USER: 'Membre',
  GUEST: 'Invité',
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  SUPER_ADMIN: 'Accès total système et gouvernance globale',
  SECRETAIRE_GENERAL: 'Gestion des membres et inscriptions',
  ADMIN: 'Supervision et gestion administrative',
  RESPONSABLE_STRUCTURE: 'Gestion des clubs et commissions',
  OPERATEUR_SAISIE: 'Enrôlement et saisie des inscriptions / règlements',
  USER: 'Accès standard aux fonctionnalités de base',
  GUEST: 'Accès limité en lecture seule',
};

export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

export function getRoleDescription(role: string, customDescription?: string | null): string {
  if (customDescription && customDescription.trim()) {
    return customDescription;
  }
  return ROLE_DESCRIPTIONS[role] || 'Rôle personnalisé';
}

export function getRoleBadgeVariant(role: string): UiBadgeVariant {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'danger';
    case 'ADMIN':
      return 'gold';
    case 'SECRETAIRE_GENERAL':
    case 'RESPONSABLE_STRUCTURE':
      return 'brand';
    case 'OPERATEUR_SAISIE':
      return 'info';
    default:
      return 'neutral';
  }
}

export function getSectionScopeLabel(scope?: SectionScope | null): string {
  switch (scope) {
    case 'GLOBAL':
      return 'Vue Globale';
    case 'FEMININE':
      return 'Section Féminine';
    default:
      return 'Section Masculine';
  }
}

export function getSectionScopeShortLabel(scope?: SectionScope | null): string {
  switch (scope) {
    case 'GLOBAL':
      return 'Global';
    case 'FEMININE':
      return 'Féminine';
    default:
      return 'Masculine';
  }
}

export function getSectionScopeBadgeVariant(scope?: SectionScope | null): UiBadgeVariant {
  switch (scope) {
    case 'GLOBAL':
      return 'brand';
    case 'FEMININE':
      return 'gold';
    default:
      return 'neutral';
  }
}

export function parseBackendDateTime(loginTimeArray?: number[]): Date | null {
  if (!loginTimeArray || loginTimeArray.length < 5) {
    return null;
  }
  const [year, month, day, hour, minute, second = 0] = loginTimeArray;
  return new Date(year, month - 1, day, hour, minute, second);
}
