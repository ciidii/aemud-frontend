import {Routes} from '@angular/router';
import {globalScopeGuard} from '../../core/guards/global-scope.guard';
import {permissionGuard} from '../../core/guards/permission.guard';
import {PeriodeMandatListComponent} from './pages/mandat-list/periode-mandat-list.component';
import {PeriodeMandatAddEditComponent} from './pages/mandat-add-edit/periode-mandat-add-edit.component';
import {PeriodeMandatDetailComponent} from './pages/mandat-detail/periode-mandat-detail.component';
import {PhaseEditComponent} from './pages/phase-edit/phase-edit.component';

export const MANDATE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'list'
  },
  {
    path: 'list',
    component: PeriodeMandatListComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['MANDAT_READ', 'MANDAT_MANAGE']},
    title: 'Gouvernance & Mandats'
  },
  {
    path: 'add',
    component: PeriodeMandatAddEditComponent,
    canActivate: [permissionGuard, globalScopeGuard],
    data: {permissions: ['MANDAT_MANAGE']},
    title: 'Nouveau Mandat'
  },
  {
    path: 'edit/:id',
    component: PeriodeMandatAddEditComponent,
    canActivate: [permissionGuard, globalScopeGuard],
    data: {permissions: ['MANDAT_MANAGE']},
    title: 'Modifier le Mandat'
  },
  {
    path: 'phases/edit/:id',
    component: PhaseEditComponent,
    canActivate: [permissionGuard, globalScopeGuard],
    data: {permissions: ['PHASE_MANAGE']},
    title: 'Modifier une Phase'
  },
  {
    path: ':id',
    component: PeriodeMandatDetailComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['MANDAT_READ', 'MANDAT_MANAGE']},
    title: 'Détails du Mandat'
  }
];

// Alias for backwards compatibility
export {MANDATE_ROUTES as PERIODE_MANDAT_ROUTES};
