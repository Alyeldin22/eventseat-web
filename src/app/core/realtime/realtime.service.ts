import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { filter, Observable, Subject } from 'rxjs';
import { AuthStore } from '../auth/auth.store';
import { API_BASE_URL } from '../config/api.config';
import { type ConnectionState, type SeatsChangedMessage } from './realtime.models';
import { type RealtimeSocket, SOCKET_FACTORY, socketEndpoint } from './socket';

/** Handshake rejections the server sends when the access token is stale. */
const AUTH_ERRORS = new Set(['TOKEN_EXPIRED', 'INVALID_TOKEN']);

/**
 * One Socket.io connection for the whole app (the client side of the API's
 * Observer pattern).
 *
 * - Connects lazily, the first time a feature asks for a live feed.
 * - Seat feeds are reference-counted per event: the first subscriber joins
 *   the event's room, the last one to leave unwatches it, and every watched
 *   event is re-joined after a reconnect.
 * - The access token is read on every (re)connect. A handshake rejected for
 *   a stale token triggers the usual single-flight refresh and a retry; when
 *   the signed-in user changes, the socket reconnects so the server moves it
 *   to the right private room.
 * - `reconnected()` tells stores to reload their HTTP snapshot, because
 *   messages sent while the connection was down are gone.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthStore);
  private readonly createSocket = inject(SOCKET_FACTORY);
  private readonly endpoint = socketEndpoint(
    inject(API_BASE_URL),
    inject(DOCUMENT).location.origin,
  );

  private socket: RealtimeSocket | null = null;
  private hasConnectedBefore = false;
  private authRetryPending = false;
  private readonly watched = new Map<string, number>();
  private readonly seatChanges$ = new Subject<SeatsChangedMessage>();
  private readonly notifications$ = new Subject<unknown>();
  private readonly reconnects$ = new Subject<void>();
  private readonly connection = signal<ConnectionState>('idle');

  readonly state = this.connection.asReadonly();
  readonly isLive = computed(() => this.connection() === 'connected');

  constructor() {
    let previousUser: string | null | undefined;
    effect(() => {
      const userId = this.auth.user()?.id ?? null;
      untracked(() => {
        if (previousUser !== undefined && previousUser !== userId) this.reconnect();
        previousUser = userId;
      });
    });
    inject(DestroyRef).onDestroy(() => this.socket?.disconnect());
  }

  /** Live seat changes of one event, for as long as the subscription lasts. */
  seatChanges(eventId: string): Observable<SeatsChangedMessage> {
    return new Observable<SeatsChangedMessage>((subscriber) => {
      const subscription = this.seatChanges$
        .pipe(filter((message) => message.eventId === eventId))
        .subscribe(subscriber);
      this.watch(eventId);
      return () => {
        subscription.unsubscribe();
        this.unwatch(eventId);
      };
    });
  }

  /** Notifications pushed to the signed-in user. */
  notifications<T>(): Observable<T> {
    return new Observable<T>((subscriber) => {
      const subscription = this.notifications$.subscribe((value) => subscriber.next(value as T));
      this.ensureConnected();
      return () => subscription.unsubscribe();
    });
  }

  /** Emits after the connection came back; reload anything derived from pushes. */
  reconnected(): Observable<void> {
    return this.reconnects$.asObservable();
  }

  private watch(eventId: string): void {
    const count = this.watched.get(eventId) ?? 0;
    this.watched.set(eventId, count + 1);
    if (count === 0 && this.socket?.connected) this.socket.emit('event:watch', eventId);
    this.ensureConnected();
  }

  private unwatch(eventId: string): void {
    const count = this.watched.get(eventId) ?? 0;
    if (count > 1) {
      this.watched.set(eventId, count - 1);
      return;
    }
    this.watched.delete(eventId);
    if (this.socket?.connected) this.socket.emit('event:unwatch', eventId);
  }

  private ensureConnected(): void {
    if (this.socket) return;
    const socket = this.createSocket(this.endpoint.url, {
      path: this.endpoint.path,
      auth: (callback) => {
        const token = this.auth.accessToken();
        callback(token ? { token } : {});
      },
    });
    socket.on('connect', () => this.onConnect());
    socket.on('disconnect', () => this.connection.set('disconnected'));
    socket.on('connect_error', (error: Error) => this.onConnectError(error));
    socket.on('seats:changed', (message: SeatsChangedMessage) => this.seatChanges$.next(message));
    socket.on('notification:new', (notification: unknown) =>
      this.notifications$.next(notification),
    );
    this.socket = socket;
    this.connection.set('connecting');
    socket.connect();
  }

  private onConnect(): void {
    this.connection.set('connected');
    this.authRetryPending = false;
    for (const eventId of this.watched.keys()) this.socket?.emit('event:watch', eventId);
    if (this.hasConnectedBefore) this.reconnects$.next();
    this.hasConnectedBefore = true;
  }

  private onConnectError(error: Error): void {
    this.connection.set('disconnected');
    // Network errors: Socket.io retries by itself. A second auth rejection in a row is not retried.
    if (!AUTH_ERRORS.has(error.message) || this.authRetryPending) return;
    // The server rejected the token; refresh it (or fall back to anonymous) and retry once.
    this.authRetryPending = true;
    this.auth.refresh().subscribe({
      next: () => this.socket?.connect(),
      error: () => this.socket?.connect(),
    });
  }

  private reconnect(): void {
    if (!this.socket) return;
    this.socket.disconnect();
    this.connection.set('connecting');
    this.socket.connect();
  }
}
