export type AemudSection = 'MASCULINE' | 'FEMININE';
export type SectionScope = AemudSection | 'GLOBAL';
export type PermissionOverrideEffect = 'GRANT' | 'DENY';

export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
  SECRETAIRE_GENERAL = 'SECRETAIRE_GENERAL',
  OPERATEUR_SAISIE = 'OPERATEUR_SAISIE',
  RESPONSABLE_STRUCTURE = 'RESPONSABLE_STRUCTURE',
  GUEST = 'GUEST',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export interface UserPermissionOverrideDto {
  permissionCode: string;
  effect: PermissionOverrideEffect;
}

export interface PermissionDto {
  code: string;
  module: string;
  label: string;
  description?: string;
  superAdminOnly: boolean;
}

export interface RoleDto {
  id: string;
  name: string;
  description?: string;
  systemRole: boolean;
  permissions: string[];
  userCount: number;
}

export interface RoleRequestDto {
  name: string;
  description?: string;
  permissions: string[];
}

export interface UserModel {
  id: string;
  username: string;
  locked: boolean;
  forcePasswordChange: boolean;
  memberId: string;
  sectionScope?: SectionScope;
  roles: (Role | string)[];
  permissions?: string[];
  inheritedPermissions?: string[];
  permissionOverrides?: UserPermissionOverrideDto[];
}
