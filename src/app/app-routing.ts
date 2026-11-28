import {Routes} from '@angular/router';
import {authGuard} from "./core/guards/auth.guard";
import {globalScopeGuard} from "./core/guards/global-scope.guard";
import {permissionGuard} from "./core/guards/permission.guard";
import {LayoutComponent} from "./shared/components/layout/layout.component";


export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth',
    pathMatch: 'full',
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'mandats',
        loadChildren: () => import('./features/mandate/mandate.routes').then(m => m.MANDATE_ROUTES),
        canActivate: [authGuard, permissionGuard],
        title: 'Gouvernance & Mandats',
        data: {permissions: ['MANDAT_READ', 'MANDAT_MANAGE', 'PHASE_READ', 'PHASE_MANAGE', 'CAMPAIGN_MANAGE']}
      },
      {
        path: 'periode-mandats',
        redirectTo: 'mandats',
        pathMatch: 'prefix',
      },
      {
        path: 'phases',
        loadChildren: () => import('./features/configuration/phase/phase.routes').then(m => m.PHASE_ROUTES),
        canActivate: [authGuard, permissionGuard, globalScopeGuard],
        title: 'Gestion des Phases',
        data: {permissions: ['PHASE_MANAGE']}
      },
      {
        path: 'shared',
        loadChildren: () => import('./shared/shared.routes').then(m => m.SHARED_ROUTES),
        canActivate: [authGuard],
        title: 'Accueil',
      },
      {
        path: 'members',
        loadChildren: () => import('./features/member/member.routes').then(m => m.MEMBER_ROUTES),
        title: 'Membres',
        canActivate: [authGuard, permissionGuard],
        data: {permissions: ['MEMBER_READ', 'MEMBER_CREATE']}
      },
      {
        path: 'configurations',
        loadChildren: () => import('./features/configuration/config.routes').then(m => m.CONFIG_ROUTES),
        canActivate: [authGuard, permissionGuard],
        title: 'Paramétrage',
        data: {permissions: ['BOURSE_READ', 'BOURSE_MANAGE', 'FORM_SCHEMA_UPDATE', 'SETTINGS_READ', 'SETTINGS_UPDATE']}
      },
      {
        path: 'organisation',
        loadChildren: () => import('./features/organisation/organisation.routes').then(m => m.ORGANISATION_ROUTES),
        canActivate: [authGuard, permissionGuard],
        title: 'Organisation associative',
        data: {permissions: ['ORGANISATION_READ', 'CLUB_MANAGE', 'COMMISSION_MANAGE']}
      },
      {
        path: 'users',
        loadChildren: () => import('./features/user/user.routes').then(m => m.USER_ROUTES),
        canActivate: [authGuard, permissionGuard],
        title: 'Utilisateurs',
        data: {permissions: ['USER_READ', 'USER_CREATE']}
      },
      {
        path: 'roles',
        loadComponent: () =>
          import('./features/user/pages/role-management/role-management.component').then(
            m => m.RoleManagementComponent
          ),
        canActivate: [authGuard, permissionGuard],
        title: 'Rôles & Permissions',
        data: {permissions: ['ROLE_READ', 'ROLE_MANAGE']}
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/user/pages/user-details/user-details.component').then(
            m => m.UserDetailsComponent
          ),
        canActivate: [authGuard],
        title: 'Mon Profil',
        data: {selfProfile: true},
      },
    ]
  },
  {
    path: 'design-system',
    loadComponent: () =>
      import('./shared/pages/design-system-showcase/design-system-showcase.component').then(
        m => m.DesignSystemShowcaseComponent
      ),
    title: 'Design System Lab — AEMUD',
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/AUTH_ROUTES').then(m => m.APP_ROUTES),
    title: 'Authentication',
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  }
];
