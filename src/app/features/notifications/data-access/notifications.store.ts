import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { type Subscription } from 'rxjs';
import { AuthStore } from '../../../core/auth/auth.store';
import { RealtimeService } from '../../../core/realtime/realtime.service';
import { type AppNotification } from './notification.models';
import { NotificationsApi } from './notifications.api';

/** How many of the newest notifications the app keeps in memory. */
export const NOTIFICATION_FEED_SIZE = 20;

interface NotificationsState {
  items: AppNotification[];
  unread: number;
  loaded: boolean;
}

const EMPTY: NotificationsState = { items: [], unread: 0, loaded: false };

/**
 * The signed-in user's notifications, app-wide (the header badge and the
 * notifications page share it). Loads the feed when someone signs in, then
 * stays current through Socket.io pushes; signing out clears it.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  private readonly api = inject(NotificationsApi);
  private readonly auth = inject(AuthStore);
  private readonly realtime = inject(RealtimeService);
  private readonly state = signal<NotificationsState>(EMPTY);
  private live: Subscription | null = null;

  readonly items = computed(() => this.state().items);
  readonly unread = computed(() => this.state().unread);
  readonly isLoaded = computed(() => this.state().loaded);
  readonly isEmpty = computed(() => this.state().loaded && this.state().items.length === 0);

  constructor() {
    effect(() => {
      const signedIn = this.auth.isAuthenticated();
      untracked(() => (signedIn ? this.start() : this.stop()));
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Re-reads the feed (also used after a reconnect, when pushes may have been missed). */
  reload(): void {
    this.api.feed(NOTIFICATION_FEED_SIZE).subscribe({
      next: ({ items, unread }) => this.state.set({ items, unread, loaded: true }),
      error: () => this.state.update((s) => ({ ...s, loaded: true })),
    });
  }

  markRead(notification: AppNotification): void {
    if (notification.readAt) return;
    // Optimistic: the badge drops at once; the server keeps the first read time.
    this.state.update((s) => ({
      ...s,
      unread: Math.max(0, s.unread - 1),
      items: s.items.map((n) =>
        n.id === notification.id ? { ...n, readAt: new Date().toISOString() } : n,
      ),
    }));
    this.api.markRead(notification.id).subscribe({ error: () => this.reload() });
  }

  markAllRead(): void {
    const now = new Date().toISOString();
    this.state.update((s) => ({
      ...s,
      unread: 0,
      items: s.items.map((n) => (n.readAt ? n : { ...n, readAt: now })),
    }));
    this.api.markAllRead().subscribe({ error: () => this.reload() });
  }

  private start(): void {
    this.reload();
    this.live?.unsubscribe();
    const live = this.realtime
      .notifications<AppNotification>()
      .subscribe((notification) => this.receive(notification));
    live.add(this.realtime.reconnected().subscribe(() => this.reload()));
    this.live = live;
  }

  private stop(): void {
    this.live?.unsubscribe();
    this.live = null;
    this.state.set(EMPTY);
  }

  private receive(notification: AppNotification): void {
    this.state.update((s) => {
      if (s.items.some((n) => n.id === notification.id)) return s;
      return {
        ...s,
        items: [notification, ...s.items].slice(0, NOTIFICATION_FEED_SIZE),
        unread: s.unread + (notification.readAt ? 0 : 1),
      };
    });
  }
}
