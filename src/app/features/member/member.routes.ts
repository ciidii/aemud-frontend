import {Routes} from '@angular/router';
import {permissionGuard} from '../../core/guards/permission.guard';
import {MemberListComponent} from "./components/member-list/member-list.component";
import {MemberDashboardComponent} from "./components/member-dashboard/member-dashboard.component";
import {MemberAddComponent} from "./components/member-add/member-add.component";

export const MEMBER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'list-members',
  },
  {
    path: 'list-members',
    component: MemberListComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['MEMBER_READ']},
    title: 'Membres — Annuaire'
  },
  {
    path: 'register-form',
    component: MemberAddComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['MEMBER_CREATE']},
    title: 'Membres — Ajout / Enrôlement'
  },
  {
    path: 'reregister',
    loadComponent: () => import('./pages/member-reregister/member-reregister.component').then(m => m.MemberReregisterComponent),
    canActivate: [permissionGuard],
    data: {permissions: ['REGISTRATION_CREATE']},
    title: 'Membres — Réinscription'
  },
  {
    path: 'reregister/:id',
    loadComponent: () => import('./pages/member-reregister/member-reregister.component').then(m => m.MemberReregisterComponent),
    canActivate: [permissionGuard],
    data: {permissions: ['REGISTRATION_CREATE']},
    title: 'Membres — Réinscription'
  },
  {
    path: 'dashboard',
    component: MemberDashboardComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['MEMBER_READ']},
    title: 'Membres — Statistiques'
  },
  {path: 'list-contribution', redirectTo: 'dashboard', pathMatch: 'full'},
  {
    path: 'details/:id',
    loadComponent: () => import('./pages/member-detail/member-detail.component').then(m => m.MemberDetailComponent),
    canActivate: [permissionGuard],
    data: {permissions: ['MEMBER_READ']},
    title: 'Membres — Fiche membre'
  },
];
