import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { loadingInterceptor } from './interceptors/loading.interceptor';
import { loggingInterceptor } from './interceptors/logging.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Cliente HTTP para consumir el microservicio Spring Boot (fetch API).
    // El interceptor de carga activa la cortina mientras hay peticiones en vuelo;
    // el de logging registra cada petición, respuesta y error en consola.
    provideHttpClient(withFetch(), withInterceptors([loggingInterceptor, loadingInterceptor])),
  ],
};
