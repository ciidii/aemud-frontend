import {Routes} from '@angular/router';
import {permissionGuard} from '../../core/guards/permission.guard';
import {AccessManagementPageComponent} from './pages/access-management/access-management-page.component';
import {UserAddComponent} from './pages/user-add/user-add.component';
import {UserDetailsComponent} from './pages/user-details/user-details.component';

export const USER_ROUTES: Routes = [
  {
    path: '',
    component: AccessManagementPageComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['USER_READ', 'USER_CREATE', 'ROLE_READ', 'ROLE_MANAGE']},
    title: 'Utilisateurs & Contrôle d\'accès',
  },
  {
    path: 'add',
    component: UserAddComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['USER_CREATE']},
    title: 'Nouvel utilisateur',
  },
  {
    path: 'add/:id',
    component: UserAddComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['USER_ASSIGN_ROLES', 'USER_MANAGE', 'USER_ASSIGN_SCOPE']},
    title: 'Modifier un utilisateur',
  },
  {
    path: 'details/:id',
    component: UserDetailsComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['USER_READ']},
    title: 'Détails utilisateur',
  },
];
