import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {Role} from '../models/user.model';
import {SessionService} from '../services/session.service';

/**
 * Guard basé sur les permissions atomiques (route.data['permissions']),
 * avec prise en charge d'un mode 'ALL' (route.data['permissionMatch'] === 'ALL')
 * et repli rétrocompatible sur route.data['roles'] si aucune permission n'est définie.
 */
export const permissionGuard: CanActivateFn = route => {
  const sessionService = inject(SessionService);
  const router = inject(Router);

  const requiredPermissions = (route.data['permissions'] as string[] | undefined) ?? [];
  const matchMode = (route.data['permissionMatch'] as 'ANY' | 'ALL' | undefined) ?? 'ANY';

  if (requiredPermissions.length > 0) {
    const allowed =
      matchMode === 'ALL'
        ? sessionService.hasAllPermissions(requiredPermissions)
        : sessionService.hasAnyPermission(requiredPermissions);
    return allowed ? true : router.createUrlTree(['/auth/unauthorized']);
  }

  const requiredRoles = (route.data['roles'] as (Role | string)[] | undefined) ?? [];
  if (requiredRoles.length === 0 || sessionService.hasAnyRole(requiredRoles)) {
    return true;
  }

  return router.createUrlTree(['/auth/unauthorized']);
};
