import { Component, inject, signal } from '@angular/core';

import { Product, ProductRequest } from './models/product';
import { ProductService } from './services/product.service';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly productService = inject(ProductService);

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly editingId = signal<number | null>(null);
  protected readonly formName = signal('');
  protected readonly formPrice = signal(0);

  constructor() {
    this.refresh();
  }

  protected refresh(): void {
    this.error.set(null);
    this.productService.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.errorMessage(err));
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
      this.error.set('El nombre es obligatorio');
      return;
    }

    const editingId = this.editingId();
    const call =
      editingId === null
        ? this.productService.create(request)
        : this.productService.update(editingId, request);

    call.subscribe({
      next: () => {
        this.cancelEdit();
        this.refresh();
      },
      error: (err) => this.error.set(this.errorMessage(err)),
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
        if (this.editingId() === product.id) {
          this.cancelEdit();
        }
        this.refresh();
      },
      error: (err) => this.error.set(this.errorMessage(err)),
    });
  }

  protected updateName(value: string): void {
    this.formName.set(value);
  }

  protected updatePrice(value: string): void {
    this.formPrice.set(Number(value));
  }

  private errorMessage(err: unknown): string {
    const body = (err as { error?: Product & Record<string, unknown> })?.error as
      | { error?: string; details?: Record<string, string> }
      | undefined;

    if (body?.details) {
      return `${body.error ?? 'Error'}: ${Object.values(body.details).join(', ')}`;
    }
    if (err instanceof Error && err.message.includes('0')) {
      return 'No se pudo conectar con el backend. ¿Está corriendo en el puerto 8080?';
    }
    return body?.error ?? 'Error inesperado';
  }
}
