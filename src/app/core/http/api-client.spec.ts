import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api.config';
import { ApiClient } from './api-client';

describe('ApiClient', () => {
  let client: ApiClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: 'http://api.test/api/v1' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(ApiClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('joins paths onto the base URL', () => {
    expect(client.url('/events')).toBe('http://api.test/api/v1/events');
    expect(client.url('events')).toBe('http://api.test/api/v1/events');
  });

  it('unwraps the success envelope', () => {
    let data: { id: string } | undefined;
    client.get<{ id: string }>('/events/1').subscribe((value) => (data = value));

    backend
      .expectOne('http://api.test/api/v1/events/1')
      .flush({ success: true, data: { id: '1' } });

    expect(data).toEqual({ id: '1' });
  });

  it('keeps meta when asked to', () => {
    let got: unknown;
    client.getWithMeta('/bookings/1').subscribe((value) => (got = value));
    backend
      .expectOne('http://api.test/api/v1/bookings/1')
      .flush({ success: true, data: { id: '1' }, meta: { serverTime: 'now' } });
    expect(got).toEqual({ data: { id: '1' }, meta: { serverTime: 'now' } });

    client.postWithMeta('/bookings', { a: 1 }).subscribe((value) => (got = value));
    const req = backend.expectOne('http://api.test/api/v1/bookings');
    expect(req.request.body).toEqual({ a: 1 });
    req.flush({ success: true, data: { id: '2' } });
    expect(got).toEqual({ data: { id: '2' }, meta: {} });
  });

  it('sends query params', () => {
    client.get('/events', { page: 2, q: 'jazz' }).subscribe();

    const req = backend.expectOne((r) => r.url === 'http://api.test/api/v1/events');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('q')).toBe('jazz');
    req.flush({ success: true, data: [] });
  });

  it('returns list items with their pagination meta', () => {
    let page: unknown;
    client.getPage<{ id: string }>('/events', { page: 2 }).subscribe((value) => (page = value));

    backend
      .expectOne((r) => r.url === 'http://api.test/api/v1/events')
      .flush({
        success: true,
        data: [{ id: 'e1' }],
        meta: { pagination: { page: 2, limit: 1, total: 3, totalPages: 3 } },
      });

    expect(page).toEqual({
      items: [{ id: 'e1' }],
      pagination: { page: 2, limit: 1, total: 3, totalPages: 3 },
    });
  });

  it('falls back to a single page when the server sends no pagination', () => {
    let page: unknown;
    client.getPage<string>('/venues').subscribe((value) => (page = value));

    backend.expectOne('http://api.test/api/v1/venues').flush({ success: true, data: ['a', 'b'] });

    expect(page).toEqual({
      items: ['a', 'b'],
      pagination: { page: 1, limit: 2, total: 2, totalPages: 1 },
    });
  });

  it('sends PATCH bodies and DELETE requests', () => {
    let patched: unknown;
    let deleted = false;
    client.patch<{ id: string }>('/events/1', { title: 'x' }).subscribe((v) => (patched = v));
    client.delete('/events/2').subscribe(() => (deleted = true));

    const patch = backend.expectOne('http://api.test/api/v1/events/1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ title: 'x' });
    patch.flush({ success: true, data: { id: '1' } });

    const del = backend.expectOne('http://api.test/api/v1/events/2');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });

    expect(patched).toEqual({ id: '1' });
    expect(deleted).toBeTrue();
  });
});
