import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { authResponse, envelope } from '../../../../testing/auth-fixtures';
import { type FakeSocket, fakeSocketFactory } from '../../../../testing/fake-socket';
import { AuthStore } from '../../../core/auth/auth.store';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { SOCKET_FACTORY } from '../../../core/realtime/socket';
import { type AppNotification } from './notification.models';
import { NotificationsStore } from './notifications.store';

const BASE = 'http://api.test/api/v1';
const FEED = `${BASE}/notifications?limit=20`;

const notification = (id: string, readAt: string | null = null): AppNotification => ({
  id,
  type: 'BOOKING_CONFIRMED',
  data: { bookingId: 'b1', eventTitle: 'Gig', seats: 1 },
  readAt,
  createdAt: '2026-12-12T18:00:00.000Z',
});

describe('NotificationsStore', () => {
  let store: NotificationsStore;
  let auth: AuthStore;
  let backend: HttpTestingController;
  let sockets: FakeSocket[];

  const signIn = (items: AppNotification[] = [], unread = 0) => {
    auth.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse()));
    TestBed.tick();
    backend.expectOne(FEED).flush({ success: true, data: items, meta: { unread } });
  };

  beforeEach(() => {
    const fake = fakeSocketFactory();
    sockets = fake.sockets;
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        { provide: SOCKET_FACTORY, useValue: fake.factory },
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
    store = TestBed.inject(NotificationsStore);
    TestBed.tick();
  });

  afterEach(() => backend.verify());

  it('stays empty and offline for guests', () => {
    expect(store.items()).toEqual([]);
    expect(sockets.length).toBe(0);
  });

  it('loads the feed on sign-in and adds live pushes on top, once', () => {
    signIn([notification('n1', '2026-12-12T18:01:00.000Z')], 0);
    expect(store.items().map((n) => n.id)).toEqual(['n1']);
    expect(sockets.length).toBe(1);

    sockets[0]!.accept();
    sockets[0]!.push('notification:new', notification('n2'));
    sockets[0]!.push('notification:new', notification('n2'));

    expect(store.items().map((n) => n.id)).toEqual(['n2', 'n1']);
    expect(store.unread()).toBe(1);
  });

  it('marks one or all read optimistically', () => {
    signIn([notification('n1'), notification('n2')], 2);

    store.markRead(store.items()[0]!);
    expect(store.unread()).toBe(1);
    backend
      .expectOne({ method: 'POST', url: `${BASE}/notifications/n1/read` })
      .flush(envelope(notification('n1', '2026-12-12T18:05:00.000Z')));
    store.markRead(store.items()[0]!); // already read: no request

    store.markAllRead();
    expect(store.unread()).toBe(0);
    expect(store.items().every((n) => n.readAt !== null)).toBeTrue();
    backend
      .expectOne({ method: 'POST', url: `${BASE}/notifications/read-all` })
      .flush(envelope({ updated: 1 }));
  });

  it('re-reads the feed when marking fails, and after a reconnect', () => {
    signIn([notification('n1')], 1);
    store.markRead(store.items()[0]!);
    backend.expectOne(`${BASE}/notifications/n1/read`).flush(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'x' } },
      {
        status: 500,
        statusText: 'Error',
      },
    );
    backend
      .expectOne(FEED)
      .flush({ success: true, data: [notification('n1')], meta: { unread: 1 } });
    expect(store.unread()).toBe(1);

    sockets[0]!.accept();
    sockets[0]!.drop();
    sockets[0]!.accept();
    backend.expectOne(FEED).flush({ success: true, data: [], meta: { unread: 0 } });
    expect(store.isEmpty()).toBeTrue();
  });

  it('clears everything on sign-out', () => {
    signIn([notification('n1')], 1);
    auth.clear();
    TestBed.tick();
    expect(store.items()).toEqual([]);
    expect(store.unread()).toBe(0);
  });
});
