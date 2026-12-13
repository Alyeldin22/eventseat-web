import { InjectionToken } from '@angular/core';
import { io } from 'socket.io-client';

/**
 * The slice of a Socket.io client socket the app uses. Keeping it this small
 * lets tests drive the realtime service with a hand-written fake.
 */
export interface RealtimeSocket {
  readonly connected: boolean;
  connect(): unknown;
  disconnect(): unknown;
  on(event: string, listener: (...args: never[]) => void): unknown;
  off(event: string, listener?: (...args: never[]) => void): unknown;
  emit(event: string, ...args: unknown[]): unknown;
}

export interface SocketOptions {
  path: string;
  /** Called on every (re)connect, so a refreshed access token is always sent. */
  auth: (callback: (data: Record<string, unknown>) => void) => void;
}

export type SocketFactory = (url: string, options: SocketOptions) => RealtimeSocket;

export const SOCKET_FACTORY = new InjectionToken<SocketFactory>('SOCKET_FACTORY', {
  providedIn: 'root',
  factory: () => (url, options) =>
    io(url, {
      path: options.path,
      auth: options.auth,
      autoConnect: false,
      // WebSocket first; if a proxy or CDN in front of the API cannot pass the
      // upgrade (e.g. a rewrite on a static host), fall back to long-polling.
      transports: ['websocket', 'polling'],
      tryAllTransports: true,
      reconnectionDelayMax: 10_000,
    }),
});

/**
 * Where the Socket.io server lives, derived from the REST base URL:
 * `http://localhost:4000/api/v1` → `http://localhost:4000` + `/api/v1/realtime`,
 * and a same-origin `/api/v1` → the page's origin + `/api/v1/realtime`.
 */
export function socketEndpoint(
  apiBaseUrl: string,
  pageOrigin: string,
): { url: string; path: string } {
  const base = new URL(apiBaseUrl, pageOrigin);
  return { url: base.origin, path: `${base.pathname.replace(/\/+$/, '')}/realtime` };
}
