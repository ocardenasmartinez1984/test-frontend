import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';

import { LoadingService } from '../services/loading.service';

/**
 * Incrementa/decrementa el contador de peticiones en vuelo para que la
 * cortina de carga cubra la pantalla durante cualquier llamada al backend.
 */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.trackStart();
  return next(req).pipe(
    catchError((err) => throwError(() => err)),
    finalize(() => loading.trackEnd()),
  );
};
