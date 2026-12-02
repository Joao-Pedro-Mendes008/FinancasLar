import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { catchError, throwError } from 'rxjs';
import { getApiBaseUrl } from './api-config';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastr = inject(ToastrService);
  const apiBase = getApiBaseUrl();

  const isBackendRequest = req.url.startsWith(apiBase);
  const token = authService.getToken();

  const authReq =
    isBackendRequest && token
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthEndpoint =
        req.url.includes('/api/auth/login') || req.url.includes('/api/usuarios/registrar');

      if (isBackendRequest && error.status === 401 && !isAuthEndpoint) {
        toastr.warning('Sua sessão expirou. Entre novamente.');
        authService.logout(true);
      }
      return throwError(() => error);
    }),
  );
};
