import { Routes } from '@angular/router';
import { OrganisationPageComponent } from './pages/organisation-page/organisation-page.component';

export const ORGANISATION_ROUTES: Routes = [
  {
    path: '',
    component: OrganisationPageComponent,
    title: 'Organisation associative',
  },
];
