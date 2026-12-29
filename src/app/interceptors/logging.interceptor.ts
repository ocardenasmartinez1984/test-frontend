import { HttpErrorResponse, HttpEvent, HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';

/**
 * Log de toda petición HTTP hacia el backend: método, URL, estado y duración.
 * Los fallos se registran como error en consola; los fallos de red (status 0)
 * como warn, porque suelen ser backend frío (Render dormido) o red degradada.
 */
export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const startedAt = performance.now();
  console.info(`[HTTP] ${req.method} ${req.urlWithParams}`);

  return next(req).pipe(
    tap((event: HttpEvent<unknown>) => {
      if (event.type === HttpEventType.Response) {
        const elapsed = Math.round(performance.now() - startedAt);
        console.info(`[HTTP] ${req.method} ${req.urlWithParams} -> ${event.status} en ${elapsed} ms`);
      }
    }),
    catchError((err) => {
      const elapsed = Math.round(performance.now() - startedAt);
      const detail = err instanceof HttpErrorResponse
        ? `status ${err.status}`
        : err instanceof Error ? err.name : String(err);
      const message = `[HTTP] ${req.method} ${req.urlWithParams} -> FALLÓ (${detail}) tras ${elapsed} ms`;
      if (err instanceof HttpErrorResponse && err.status === 0) {
        console.warn(message);
      } else {
        console.error(message, err instanceof HttpErrorResponse ? err.error : err);
      }
      return throwError(() => err);
    }),
  );
};
