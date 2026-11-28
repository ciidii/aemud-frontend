import {Routes} from '@angular/router';
import {authGuard} from "./core/guards/auth.guard";
import {LayoutComponent} from "./shared/components/layout/layout.component";
import {Role} from "./core/models/user.model";
import {roleGuard} from "./core/guards/role.guard";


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
        canActivate: [authGuard, roleGuard],
        title: 'Gouvernance & Mandats',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'periode-mandats',
        redirectTo: 'mandats',
        pathMatch: 'prefix',
      },
      {
        path: 'phases',
        loadChildren: () => import('./features/configuration/phase/phase.routes').then(m => m.PHASE_ROUTES),
        canActivate: [authGuard, roleGuard],
        title: 'Gestion des Phases',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'shared',
        loadChildren: () => import('./shared/shared.routes').then(m => m.SHARED_ROUTES),
        canActivate: [authGuard, roleGuard],
        title: 'Accueil',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'members',
        loadChildren: () => import('./features/member/member.routes').then(m => m.MEMBER_ROUTES),
        title: 'Membres',
        canActivate: [authGuard, roleGuard],
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'configurations',
        loadChildren: () => import('./features/configuration/config.routes').then(m => m.CONFIG_ROUTES),
        canActivate: [authGuard, roleGuard],
        title: 'Paramétrage',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'organisation',
        loadChildren: () => import('./features/organisation/organisation.routes').then(m => m.ORGANISATION_ROUTES),
        canActivate: [authGuard, roleGuard],
        title: 'Organisation associative',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN, Role.SECRETAIRE_GENERAL, Role.USER]}
      },
      {
        path: 'users',
        loadChildren: () => import('./features/user/user.routes').then(m => m.USER_ROUTES),
        canActivate: [authGuard, roleGuard],
        title: 'Users',
        data: {roles: [Role.SUPER_ADMIN, Role.ADMIN]}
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
  }
  ,
  {
    path: '**',
    redirectTo: 'auth/login',
  }
];
