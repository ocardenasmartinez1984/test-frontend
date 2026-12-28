import { computed, Injectable, signal } from '@angular/core';

/**
 * Estado global de carga: cuenta las peticiones HTTP en vuelo para que
 * la "cortina" (overlay) se muestre mientras el front espera al backend.
 */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendingCount = signal(0);

  /** Cierto mientras existe al menos una petición en curso. */
  readonly busy = computed(() => this.pendingCount() > 0);

  trackStart(): void {
    this.pendingCount.update((count) => count + 1);
  }

  trackEnd(): void {
    this.pendingCount.update((count) => Math.max(0, count - 1));
  }
}
