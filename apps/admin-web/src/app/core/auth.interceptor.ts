import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { EditorDraftRecoveryService } from './editor-draft-recovery.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const draftRecovery = inject(EditorDraftRecoveryService);
  const isAuthEndpoint = request.url.includes('/auth/login') ||
    request.url.includes('/auth/forgot-password') ||
    request.url.includes('/auth/reset-password');

  return next(request.clone({ withCredentials: true })).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthEndpoint && !router.url.startsWith('/login')) {
        draftRecovery.captureForSessionExpiry();
        const returnUrl = router.url.startsWith('/') ? router.url : '/articles';
        void router.navigate(['/login'], { queryParams: { returnUrl } });
      }
      return throwError(() => error);
    })
  );
};

