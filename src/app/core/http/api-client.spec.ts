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

  it('sends query params', () => {
    client.get('/events', { page: 2, q: 'jazz' }).subscribe();

    const req = backend.expectOne((r) => r.url === 'http://api.test/api/v1/events');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('q')).toBe('jazz');
    req.flush({ success: true, data: [] });
  });

  it('passes credentials and headers through for posts', () => {
    client
      .post('/auth/refresh', {}, { withCredentials: true, headers: { 'X-Requested-With': 'x' } })
      .subscribe();

    const req = backend.expectOne('http://api.test/api/v1/auth/refresh');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBeTrue();
    expect(req.request.headers.get('X-Requested-With')).toBe('x');
    req.flush({ success: true, data: null });
  });

  it('unwraps patch responses', () => {
    let data: { role: string } | undefined;
    client.patch<{ role: string }>('/users/1/role', { role: 'ADMIN' }).subscribe((v) => (data = v));

    const req = backend.expectOne('http://api.test/api/v1/users/1/role');
    expect(req.request.method).toBe('PATCH');
    req.flush({ success: true, data: { role: 'ADMIN' } });

    expect(data).toEqual({ role: 'ADMIN' });
  });
});
