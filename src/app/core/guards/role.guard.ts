import {CanActivateFn, Router} from '@angular/router';
import {inject} from '@angular/core';
import {Role} from '../models/user.model';
import {SessionService} from '../services/session.service';

export const roleGuard: CanActivateFn = (route) => {
  const sessionService = inject(SessionService);
  const router = inject(Router);
  const requiredRoles = (route.data['roles'] as Role[] | undefined) ?? [];

  if (sessionService.hasAnyRole(requiredRoles)) {
    return true;
  }

  return router.createUrlTree(['/auth/unauthorized']);
};
