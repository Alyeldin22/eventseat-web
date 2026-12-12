import {
  type RealtimeSocket,
  type SocketFactory,
  type SocketOptions,
} from '../app/core/realtime/socket';

type Listener = (...args: never[]) => void;

/** A Socket.io stand-in: tests play the server by calling `accept`, `reject` and `push`. */
export class FakeSocket implements RealtimeSocket {
  connected = false;
  connectCalls = 0;
  readonly emitted: unknown[][] = [];
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(
    readonly url: string,
    readonly options: SocketOptions,
  ) {}

  connect(): this {
    this.connectCalls += 1;
    return this;
  }

  disconnect(): this {
    if (this.connected) {
      this.connected = false;
      this.fire('disconnect', 'io client disconnect');
    }
    return this;
  }

  on(event: string, listener: Listener): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener);
    return this;
  }

  off(event: string, listener?: Listener): this {
    if (listener) this.listeners.get(event)?.delete(listener);
    else this.listeners.delete(event);
    return this;
  }

  emit(event: string, ...args: unknown[]): this {
    this.emitted.push([event, ...args]);
    return this;
  }

  /** The handshake data the client would send now. */
  handshake(): Record<string, unknown> {
    let data: Record<string, unknown> = {};
    this.options.auth((value) => (data = value));
    return data;
  }

  /** Server accepts the connection. */
  accept(): void {
    this.connected = true;
    this.fire('connect');
  }

  /** Server rejects the handshake with an error code. */
  reject(code: string): void {
    this.connected = false;
    this.fire('connect_error', new Error(code));
  }

  /** Server drops the connection. */
  drop(): void {
    this.connected = false;
    this.fire('disconnect', 'transport close');
  }

  /** Server sends a message. */
  push(event: string, payload: unknown): void {
    this.fire(event, payload);
  }

  private fire(event: string, ...args: unknown[]): void {
    for (const listener of [...(this.listeners.get(event) ?? [])]) {
      (listener as (...a: unknown[]) => void)(...args);
    }
  }
}

/** A socket factory that records every socket it creates. */
export function fakeSocketFactory(): { factory: SocketFactory; sockets: FakeSocket[] } {
  const sockets: FakeSocket[] = [];
  return {
    sockets,
    factory: (url, options) => {
      const socket = new FakeSocket(url, options);
      sockets.push(socket);
      return socket;
    },
  };
}
