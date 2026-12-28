import { DatePipe } from '@angular/common';
import { Component, inject, signal, WritableSignal } from '@angular/core';

import { Product, ProductRequest } from './models/product';
import { Message } from './models/message';
import { MessageService } from './services/message.service';
import { ProductService } from './services/product.service';
import { LoadingService } from './services/loading.service';

@Component({
  selector: 'app-root',
  imports: [DatePipe],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly productService = inject(ProductService);
  private readonly messageService = inject(MessageService);
  private readonly loadingService = inject(LoadingService);

  /** Cierto mientras hay peticiones HTTP en vuelo: controla la cortina. */
  protected readonly busy = this.loadingService.busy;

  protected readonly messages = signal<Message[]>([]);
  protected readonly messageDraft = signal('');
  protected readonly messageError = signal<string | null>(null);
  protected readonly messageSuccess = signal<string | null>(null);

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
    this.messageService.received$.subscribe((message) => {
      this.messages.update((current) => [...current, message]);
    });
  }

  protected updateDraft(value: string): void {
    this.messageDraft.set(value);
  }

  protected sendMessage(event: Event): void {
    event.preventDefault();
    const content = this.messageDraft().trim();
    if (content === '') {
      return;
    }
    this.messageService.send(content).subscribe({
      next: () => {
        this.messageDraft.set('');
        this.flash(this.messageSuccess, 'Mensaje enviado a Kafka');
      },
      error: () =>
        this.flash(
          this.messageError,
          'No se pudo enviar el mensaje al backend/Kafka',
        ),
    });
  }

  protected refresh(): void {
    this.productService.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err) => {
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
        this.cancelEdit();
        this.flash(this.success, creating ? 'Producto creado' : 'Producto actualizado');
        this.refresh();
      },
      error: (err) => this.flash(this.error, this.errorMessage(err), 6000),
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
        this.flash(this.success, `Producto "${product.name}" eliminado`);
        this.refresh();
      },
      error: (err) => this.flash(this.error, this.errorMessage(err), 6000),
    });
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
    if (err instanceof Error && err.message.includes('0')) {
      return 'No se pudo conectar con el backend. ¿Está corriendo en el puerto 8080?';
    }
    return body?.error ?? 'Error inesperado';
  }
}
