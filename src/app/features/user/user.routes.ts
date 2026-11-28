import {Routes} from '@angular/router';
import {permissionGuard} from '../../core/guards/permission.guard';
import {UserListComponent} from './pages/user-list/user-list.component';
import {UserAddComponent} from './pages/user-add/user-add.component';
import {UserDetailsComponent} from './pages/user-details/user-details.component';

export const USER_ROUTES: Routes = [
  {
    path: '',
    component: UserListComponent,
    canActivate: [permissionGuard],
    data: {permissions: ['USER_READ']},
    title: 'Liste des utilisateurs',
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
