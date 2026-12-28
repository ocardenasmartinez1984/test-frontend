import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError, timeout } from 'rxjs';

import { LoadingService } from '../services/loading.service';

/**
 * Límite para cada petición: garantiza que el observable siempre termina
 * (completa, falla o expira) y que la cortina de carga nunca quede pegada.
 */
const REQUEST_TIMEOUT_MS = 30_000;

/**
 * Incrementa/decrementa el contador de peticiones en vuelo para que la
 * cortina de carga cubra la pantalla durante cualquier llamada al backend.
 * El timeout evita que una petición colgada deje la cortina visible para
 * siempre (p. ej. backend frío en Render o red degradada).
 */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.trackStart();
  return next(req).pipe(
    timeout(REQUEST_TIMEOUT_MS),
    catchError((err) => throwError(() => err)),
    finalize(() => loading.trackEnd()),
  );
};
