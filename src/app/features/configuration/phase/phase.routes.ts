import {Routes} from '@angular/router';
import {permissionGuard} from '../../../core/guards/permission.guard';
import {PhaseEditComponent} from '../../mandate/pages/phase-edit/phase-edit.component';

export const PHASE_ROUTES: Routes = [
  {
    path: 'edit/:id',
    component: PhaseEditComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['PHASE_MANAGE']},
    title: 'Modifier une Phase'
  }
];
