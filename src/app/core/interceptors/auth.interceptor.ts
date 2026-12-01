import {inject} from '@angular/core';
import {HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest} from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import {AuthHttpService} from "../../features/auth/services/auth-http.service";
import {ToastService} from "../services/toast.service";

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthHttpService);
  const toastService = inject(ToastService);

  // Clone the request to add the withCredentials flag.
  // This is necessary for the browser to send the HttpOnly auth cookie.
  const authReq = req.clone({
    withCredentials: true,
  });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthEndpoint = error.url?.includes("auth/authenticate") || error.url?.includes("auth/logout");
      if (error.status === 401 && !isAuthEndpoint) {
        toastService.warning("Votre session a expiré. Veuillez vous reconnecter.", {
          id: 'session-expired',
        });
        authService.logout().subscribe();
      } else if (error.status === 403 && !isAuthEndpoint) {
        toastService.error("Accès refusé", {
          description: "Vous n'avez pas les permissions nécessaires pour effectuer cette action.",
        });
      }
      return throwError(() => error);
    })
  );
};
