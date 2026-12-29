import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, WritableSignal } from '@angular/core';
import { TimeoutError } from 'rxjs';

import { Product, ProductRequest } from './models/product';
import { ProductService } from './services/product.service';
import { LoadingService } from './services/loading.service';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly productService = inject(ProductService);
  private readonly loadingService = inject(LoadingService);

  /** Cierto mientras hay peticiones HTTP en vuelo: controla la cortina. */
  protected readonly busy = this.loadingService.busy;

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  protected readonly editingId = signal<number | null>(null);
  protected readonly formName = signal('');
  protected readonly formPrice = signal(0);

  private readonly flashTimers = new Map<WritableSignal<string | null>, ReturnType<typeof setTimeout>>();

  constructor() {
    this.refresh();
  }

  protected refresh(): void {
    this.productService.list().subscribe({
      next: (products) => {
        console.info(`[App] Productos cargados: ${products.length}`);
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[App] Fallo al cargar productos', err);
        this.flash(this.error, this.errorMessage(err), 6000);
        this.loading.set(false);
      },
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const request: ProductRequest = {
      name: this.formName().trim(),
      price: this.formPrice(),
    };
    if (request.name === '') {
      this.flash(this.error, 'El nombre es obligatorio');
      return;
    }

    const editingId = this.editingId();
    const creating = editingId === null;
    const call = creating
      ? this.productService.create(request)
      : this.productService.update(editingId!, request);

    call.subscribe({
      next: () => {
        console.info(`[App] Producto ${creating ? 'creado' : 'actualizado'}: ${request.name}`);
        this.cancelEdit();
        this.flash(this.success, creating ? 'Producto creado' : 'Producto actualizado');
        this.refresh();
      },
      error: (err) => {
        console.error(`[App] Fallo al ${creating ? 'crear' : 'actualizar'} producto`, err);
        this.flash(this.error, this.errorMessage(err), 6000);
      },
    });
  }

  protected startEdit(product: Product): void {
    this.editingId.set(product.id);
    this.formName.set(product.name);
    this.formPrice.set(product.price);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.formName.set('');
    this.formPrice.set(0);
  }

  protected remove(product: Product): void {
    this.productService.remove(product.id).subscribe({
      next: () => {
        console.info(`[App] Producto eliminado: ${product.name} (id ${product.id})`);
        if (this.editingId() === product.id) {
          this.cancelEdit();
        }
        this.flash(this.success, `Producto "${product.name}" eliminado`);
        this.refresh();
      },
      error: (err) => {
        console.error(`[App] Fallo al eliminar producto ${product.id}`, err);
        this.flash(this.error, this.errorMessage(err), 6000);
      },
    });
  }

  protected formatPrice(price: number): string {
    return new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? '—'
      : new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  protected updateName(value: string): void {
    this.formName.set(value);
  }

  protected updatePrice(value: string): void {
    this.formPrice.set(Number(value));
  }

  private flash(
    target: WritableSignal<string | null>,
    message: string,
    durationMs = 4000,
  ): void {
    const previous = this.flashTimers.get(target);
    if (previous) {
      clearTimeout(previous);
    }
    target.set(message);
    this.flashTimers.set(
      target,
      setTimeout(() => target.set(null), durationMs),
    );
  }

  private errorMessage(err: unknown): string {
    const body = (err as { error?: Product & Record<string, unknown> })?.error as
      | { error?: string; details?: Record<string, string> }
      | undefined;

    if (body?.details) {
      return `${body.error ?? 'Error'}: ${Object.values(body.details).join(', ')}`;
    }
    if (err instanceof TimeoutError) {
      return 'El backend tardó demasiado en responder. '
        + 'Si es la primera carga, el servicio puede estar despertando; reintenta en unos momentos.';
    }
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'No se pudo conectar con el backend o la respuesta tardó demasiado. '
          + 'En desarrollo, verifica que Spring Boot corra en el puerto 8080.';
      }
      return `Error ${err.status}: ${err.statusText || 'petición fallida'}`;
    }
    return body?.error ?? 'Error inesperado';
  }
}
