import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authResponse, envelope, failure } from '../../../../testing/auth-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { LoginPage } from './login-page';

const BASE = 'http://api.test/api/v1';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let backend: HttpTestingController;
  let router: Router;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(LoginPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  function type(selector: string, value: string): void {
    const input = el.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`missing ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function submit(): void {
    el.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    fixture.detectChanges();
  }

  it('shows translated validation errors and does not call the API when invalid', () => {
    submit();

    expect(el.textContent).toContain('This field is required.');
    expect(el.querySelector('#email')?.getAttribute('aria-invalid')).toBe('true');
    backend.expectNone(`${BASE}/auth/login`);
  });

  it('signs in and returns to the requested page', () => {
    fixture.componentRef.setInput('returnUrl', '/account');
    type('#email', 'aly@example.com');
    type('#password', 'Secret123');
    submit();

    const req = backend.expectOne(`${BASE}/auth/login`);
    expect(req.request.body).toEqual({ email: 'aly@example.com', password: 'Secret123' });
    req.flush(envelope(authResponse()));

    expect(router.navigateByUrl).toHaveBeenCalledWith('/account');
  });

  it('ignores an external return URL', () => {
    fixture.componentRef.setInput('returnUrl', 'https://evil.example');
    type('#email', 'aly@example.com');
    type('#password', 'Secret123');
    submit();

    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse()));

    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('shows the translated server error and clears the password', () => {
    type('#email', 'aly@example.com');
    type('#password', 'Wrong1234');
    submit();

    backend
      .expectOne(`${BASE}/auth/login`)
      .flush(failure('INVALID_CREDENTIALS'), { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(el.querySelector('[data-testid=form-error]')?.textContent?.trim()).toBe(
      'Email or password is incorrect.',
    );
    expect(el.querySelector<HTMLInputElement>('#password')?.value).toBe('');
  });

  it('explains why the user was sent here after a session expired', () => {
    fixture.componentRef.setInput('reason', 'expired');
    fixture.detectChanges();

    expect(el.textContent).toContain('Your session has ended.');
  });

  it('toggles password visibility', () => {
    const toggle = el.querySelector<HTMLButtonElement>('button[aria-pressed]');
    toggle?.click();
    fixture.detectChanges();

    expect(el.querySelector('#password')?.getAttribute('type')).toBe('text');
  });
});
