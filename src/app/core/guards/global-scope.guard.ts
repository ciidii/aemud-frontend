import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {SessionService} from '../services/session.service';

/**
 * Protects global-governance routes (creating/editing/deleting mandates and phases)
 * which are strictly restricted to principals holding GLOBAL section scope.
 */
export const globalScopeGuard: CanActivateFn = () => {
  const sessionService = inject(SessionService);
  const router = inject(Router);

  if (sessionService.isGlobalScope()) {
    return true;
  }

  return router.createUrlTree(['/auth/unauthorized']);
};
