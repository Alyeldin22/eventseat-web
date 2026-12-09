import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authResponse, envelope, failure } from '../../../../testing/auth-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { RegisterPage } from './register-page';

const BASE = 'http://api.test/api/v1';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let backend: HttpTestingController;
  let router: Router;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RegisterPage, getTranslocoTestingModule()],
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
    fixture = TestBed.createComponent(RegisterPage);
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

  function fillValid(): void {
    type('#name', 'Aly Eldin');
    type('#email', 'aly@example.com');
    type('#password', 'Secret123');
  }

  function submit(): void {
    el.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    fixture.detectChanges();
  }

  it('checks password strength on the client', () => {
    type('#password', 'abcdefgh');
    fixture.detectChanges();

    expect(el.textContent).toContain('Must contain at least one digit.');
  });

  it('registers as an attendee by default', () => {
    fillValid();
    submit();

    const req = backend.expectOne(`${BASE}/auth/register`);
    expect(req.request.body).toEqual({
      name: 'Aly Eldin',
      email: 'aly@example.com',
      password: 'Secret123',
      role: 'ATTENDEE',
    });
    req.flush(envelope(authResponse()));
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('lets the user sign up as an organizer', () => {
    fillValid();
    const radios = el.querySelectorAll<HTMLInputElement>('input[type=radio]');
    radios[1]?.click();
    submit();

    const req = backend.expectOne(`${BASE}/auth/register`);
    expect((req.request.body as { role: string }).role).toBe('ORGANIZER');
    req.flush(envelope(authResponse('t', 'ORGANIZER')));
  });

  it('shows a taken email next to the email field', () => {
    fillValid();
    submit();

    backend
      .expectOne(`${BASE}/auth/register`)
      .flush(failure('EMAIL_ALREADY_REGISTERED'), { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(el.querySelector('#email-error')?.textContent?.trim()).toBe(
      'An account with this email already exists.',
    );
    expect(el.querySelector('[data-testid=form-error]')).toBeNull();
  });

  it('shows other server errors at the top of the form', () => {
    fillValid();
    submit();

    backend
      .expectOne(`${BASE}/auth/register`)
      .flush(failure('TOO_MANY_REQUESTS'), { status: 429, statusText: 'Too Many Requests' });
    fixture.detectChanges();

    expect(el.querySelector('[data-testid=form-error]')?.textContent).toContain(
      'Too many attempts',
    );
  });
});
