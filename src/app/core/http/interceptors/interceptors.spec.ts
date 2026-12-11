import { DOCUMENT } from '@angular/common';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../config/api.config';
import { ApiError } from '../api-error';
import { acceptLanguageInterceptor } from './accept-language.interceptor';
import { apiErrorInterceptor } from './api-error.interceptor';

const BASE = 'http://api.test/api/v1';

describe('HTTP interceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(withInterceptors([acceptLanguageInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    TestBed.inject(DOCUMENT).documentElement.lang = 'ar';
  });

  afterEach(() => {
    backend.verify();
    TestBed.inject(DOCUMENT).documentElement.lang = 'en';
  });

  describe('acceptLanguageInterceptor', () => {
    it('adds Accept-Language to API requests', () => {
      http.get(`${BASE}/health/live`).subscribe();

      const req = backend.expectOne(`${BASE}/health/live`);
      expect(req.request.headers.get('Accept-Language')).toBe('ar');
      req.flush({});
    });

    it('leaves non-API requests untouched', () => {
      http.get('/i18n/en.json').subscribe();

      const req = backend.expectOne('/i18n/en.json');
      expect(req.request.headers.has('Accept-Language')).toBeFalse();
      req.flush({});
    });
  });

  describe('apiErrorInterceptor', () => {
    it('maps the error envelope to an ApiError with the server code', () => {
      let received: unknown;
      http.get(`${BASE}/health/ready`).subscribe({ error: (error: unknown) => (received = error) });

      backend.expectOne(`${BASE}/health/ready`).flush(
        {
          success: false,
          error: { code: 'SERVICE_UNAVAILABLE', message: 'Service is not ready', requestId: 'r1' },
        },
        { status: 503, statusText: 'Service Unavailable' },
      );

      expect(received).toBeInstanceOf(ApiError);
      const apiError = received as ApiError;
      expect(apiError.code).toBe('SERVICE_UNAVAILABLE');
      expect(apiError.status).toBe(503);
      expect(apiError.requestId).toBe('r1');
      expect(apiError.translationKey).toBe('errors.SERVICE_UNAVAILABLE');
    });

    it('maps connection failures to NETWORK_ERROR', () => {
      let received: ApiError | undefined;
      http.get(`${BASE}/x`).subscribe({ error: (error: ApiError) => (received = error) });

      backend.expectOne(`${BASE}/x`).error(new ProgressEvent('error'), { status: 0 });

      expect(received?.code).toBe('NETWORK_ERROR');
    });

    it('maps non-envelope failures to UNKNOWN_ERROR', () => {
      let received: ApiError | undefined;
      http.get(`${BASE}/x`).subscribe({ error: (error: ApiError) => (received = error) });

      backend
        .expectOne(`${BASE}/x`)
        .flush('Bad gateway', { status: 502, statusText: 'Bad Gateway' });

      expect(received?.code).toBe('UNKNOWN_ERROR');
      expect(received?.status).toBe(502);
    });
  });
});
