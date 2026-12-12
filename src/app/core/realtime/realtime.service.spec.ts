import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { type FakeSocket, fakeSocketFactory } from '../../../testing/fake-socket';
import { type User } from '../auth/auth.models';
import { AuthStore } from '../auth/auth.store';
import { API_BASE_URL } from '../config/api.config';
import { type SeatsChangedMessage } from './realtime.models';
import { RealtimeService } from './realtime.service';
import { SOCKET_FACTORY, socketEndpoint } from './socket';

const change = (eventId: string, seatIds = ['A-1']): SeatsChangedMessage => ({
  eventId,
  seatIds,
  status: 'HELD',
  at: '2026-12-12T18:00:00.000Z',
});

const user = (id: string): User => ({
  id,
  email: `${id}@example.com`,
  name: id,
  role: 'ATTENDEE',
  createdAt: '2026-12-01T00:00:00.000Z',
});

describe('socketEndpoint', () => {
  it('splits an absolute API base into origin and socket path', () => {
    expect(socketEndpoint('http://localhost:4000/api/v1', 'http://localhost:4200')).toEqual({
      url: 'http://localhost:4000',
      path: '/api/v1/realtime',
    });
  });

  it('resolves a same-origin base against the page', () => {
    expect(socketEndpoint('/api/v1/', 'https://eventseat.app')).toEqual({
      url: 'https://eventseat.app',
      path: '/api/v1/realtime',
    });
  });
});

describe('RealtimeService', () => {
  let service: RealtimeService;
  let sockets: FakeSocket[];
  let auth: {
    user: ReturnType<typeof signal<User | null>>;
    accessToken: ReturnType<typeof signal<string | null>>;
    refresh: jasmine.Spy;
  };

  const socket = () => sockets[0]!;

  beforeEach(() => {
    const fake = fakeSocketFactory();
    sockets = fake.sockets;
    auth = {
      user: signal<User | null>(null),
      accessToken: signal<string | null>(null),
      refresh: jasmine.createSpy('refresh').and.returnValue(of('fresh')),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: SOCKET_FACTORY, useValue: fake.factory },
        { provide: API_BASE_URL, useValue: 'http://localhost:4000/api/v1' },
        { provide: AuthStore, useValue: auth },
      ],
    });
    service = TestBed.inject(RealtimeService);
    TestBed.tick();
  });

  it('connects lazily, on the first live feed', () => {
    expect(sockets.length).toBe(0);
    expect(service.state()).toBe('idle');

    const sub = service.seatChanges('e1').subscribe();
    expect(sockets.length).toBe(1);
    expect(socket().url).toBe('http://localhost:4000');
    expect(socket().options.path).toBe('/api/v1/realtime');
    expect(service.state()).toBe('connecting');

    socket().accept();
    expect(service.isLive()).toBeTrue();
    expect(socket().emitted).toEqual([['event:watch', 'e1']]);
    sub.unsubscribe();
  });

  it('delivers only the watched event’s seat changes', () => {
    const received: SeatsChangedMessage[] = [];
    const sub = service.seatChanges('e1').subscribe((m) => received.push(m));
    socket().accept();

    socket().push('seats:changed', change('e2'));
    socket().push('seats:changed', change('e1', ['B-2']));

    expect(received).toEqual([change('e1', ['B-2'])]);
    sub.unsubscribe();
  });

  it('reference-counts watchers per event', () => {
    const a = service.seatChanges('e1').subscribe();
    socket().accept();
    const b = service.seatChanges('e1').subscribe();
    a.unsubscribe();
    expect(socket().emitted).toEqual([['event:watch', 'e1']]);

    b.unsubscribe();
    expect(socket().emitted).toEqual([
      ['event:watch', 'e1'],
      ['event:unwatch', 'e1'],
    ]);
  });

  it('re-joins watched events after a reconnect and announces it', () => {
    let reconnects = 0;
    service.reconnected().subscribe(() => reconnects++);
    const sub = service.seatChanges('e1').subscribe();
    socket().accept();
    expect(reconnects).toBe(0);

    socket().drop();
    expect(service.state()).toBe('disconnected');
    socket().accept();

    expect(reconnects).toBe(1);
    expect(socket().emitted).toEqual([
      ['event:watch', 'e1'],
      ['event:watch', 'e1'],
    ]);
    sub.unsubscribe();
  });

  it('sends the current access token on every handshake', () => {
    service.notifications().subscribe();
    expect(socket().handshake()).toEqual({});
    auth.accessToken.set('token-2');
    expect(socket().handshake()).toEqual({ token: 'token-2' });
  });

  it('refreshes a stale token once and retries the handshake', () => {
    service.notifications().subscribe();
    const before = socket().connectCalls;

    socket().reject('TOKEN_EXPIRED');
    expect(auth.refresh).toHaveBeenCalledTimes(1);
    expect(socket().connectCalls).toBe(before + 1);

    // A second rejection in a row is not retried (no refresh loop).
    socket().reject('INVALID_TOKEN');
    expect(auth.refresh).toHaveBeenCalledTimes(1);
  });

  it('retries anonymously when the refresh fails, and ignores network errors', () => {
    auth.refresh.and.returnValue(throwError(() => new Error('signed out')));
    service.notifications().subscribe();
    const before = socket().connectCalls;

    socket().reject('websocket error');
    expect(auth.refresh).not.toHaveBeenCalled();

    socket().reject('TOKEN_EXPIRED');
    expect(socket().connectCalls).toBe(before + 1);
  });

  it('delivers pushed notifications', () => {
    const received: unknown[] = [];
    service.notifications().subscribe((n) => received.push(n));
    socket().accept();
    socket().push('notification:new', { id: 'n1' });
    expect(received).toEqual([{ id: 'n1' }]);
  });

  it('reconnects when the signed-in user changes', () => {
    service.notifications().subscribe();
    socket().accept();
    const before = socket().connectCalls;

    auth.user.set(user('u1'));
    TestBed.tick();
    expect(socket().connectCalls).toBe(before + 1);

    auth.user.set(user('u1'));
    TestBed.tick();
    expect(socket().connectCalls).toBe(before + 1);
  });
});
