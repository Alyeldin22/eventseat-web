import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';

/** Wall-clock source, replaceable in tests. */
export const NOW = new InjectionToken<() => number>('NOW', {
  providedIn: 'root',
  factory: () => () => Date.now(),
});

/**
 * The server's idea of "now". Hold countdowns must match the server, not a
 * device clock that may be minutes off, so every response that carries
 * `meta.serverTime` updates the offset between the two.
 */
@Injectable({ providedIn: 'root' })
export class ServerClock {
  private readonly localNow = inject(NOW);
  private readonly offset = signal(0);

  /** Milliseconds to add to the local clock to get server time. */
  readonly offsetMs = computed(() => this.offset());

  sync(serverTime: string | null): void {
    if (!serverTime) return;
    const server = Date.parse(serverTime);
    if (Number.isFinite(server)) this.offset.set(server - this.localNow());
  }

  now(): number {
    return this.localNow() + this.offset();
  }
}
