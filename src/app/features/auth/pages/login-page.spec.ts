import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { AuthStore } from '../../../core/auth/auth.store';
import { ApiError } from '../../../core/http/api-error';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let login: jasmine.Spy;
  let router: Router;
  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  function type(selector: string, value: string): void {
    const input = element().querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`no ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function submit(): void {
    element().querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    login = jasmine.createSpy('login').and.returnValue(of({ id: 'u1' }));
    TestBed.configureTestingModule({
      imports: [LoginPage, getTranslocoTestingModule()],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: { login, endedReasonKey: signal<string | null>(null) } },
      ],
    });
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
  });

  it('shows translated validation errors and does not call the API for an invalid form', () => {
    submit();

    expect(login).not.toHaveBeenCalled();
    expect(element().querySelector('#login-email-error')?.textContent).toContain(
      'This field is required.',
    );
    expect(element().querySelector('#login-email')?.getAttribute('aria-describedby')).toBe(
      'login-email-error',
    );
  });

  it('signs in and goes to the safe return URL', () => {
    fixture.componentRef.setInput('returnUrl', '/account');
    type('#login-email', 'alice@example.com');
    type('#login-password', 'Passw0rd');

    submit();

    expect(login).toHaveBeenCalledWith({ email: 'alice@example.com', password: 'Passw0rd' });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/account');
  });

  it('ignores an external return URL', () => {
    fixture.componentRef.setInput('returnUrl', 'https://evil.example.com');
    type('#login-email', 'alice@example.com');
    type('#login-password', 'Passw0rd');

    submit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('shows the translated API error', () => {
    login.and.returnValue(
      throwError(() => new ApiError('INVALID_CREDENTIALS', 'Email or password is incorrect', 401)),
    );
    type('#login-email', 'alice@example.com');
    type('#login-password', 'wrong');

    submit();

    expect(element().querySelector('[role="alert"]')?.textContent).toContain(
      'Email or password is incorrect.',
    );
  });

  it('toggles password visibility accessibly', () => {
    const toggle = element().querySelector<HTMLButtonElement>('button[aria-pressed]');
    const password = element().querySelector<HTMLInputElement>('#login-password');

    expect(password?.type).toBe('password');
    toggle?.click();
    fixture.detectChanges();

    expect(password?.type).toBe('text');
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
  });
});
