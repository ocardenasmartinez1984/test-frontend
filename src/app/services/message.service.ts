import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, share, Subject } from 'rxjs';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';

import { environment } from '../../environments/environment';
import { Message } from '../models/message';

/**
 * Puente con Kafka a través del backend:
 *  - send() publica un mensaje vía POST /api/messages, que el backend produce al topic.
 *  - stream() recibe en tiempo real los mensajes que el backend consume de Kafka
 *    y reenvía por el WebSocket /ws/messages.
 */
@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly publishUrl = `${environment.apiUrl}/api/messages`;

  private readonly socket$: WebSocketSubject<Message>;
  readonly received$: Subject<Message> = new Subject<Message>();

  constructor() {
    this.socket$ = webSocket<Message>(this.wsUrl());
    this.socket$
      .pipe(share())
      .subscribe({
        next: (message) => this.received$.next(message),
        error: () => this.received$.complete(),
      });
  }

  send(content: string): Observable<Message> {
    return this.http.post<Message>(this.publishUrl, { content });
  }

  private wsUrl(): string {
    if (environment.apiUrl) {
      return `${environment.apiUrl.replace(/^http/, 'ws')}/ws/messages`;
    }
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    return `${scheme}://${location.host}/ws/messages`;
  }
}
