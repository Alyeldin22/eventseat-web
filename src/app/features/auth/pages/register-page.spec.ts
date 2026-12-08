import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { AuthStore } from '../../../core/auth/auth.store';
import { ApiError } from '../../../core/http/api-error';
import { RegisterPage } from './register-page';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let register: jasmine.Spy;
  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  function type(selector: string, value: string): void {
    const input = element().querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`no ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function fillValidForm(): void {
    type('#register-name', 'Alice');
    type('#register-email', 'alice@example.com');
    type('#register-password', 'Passw0rd');
    type('#register-confirm', 'Passw0rd');
  }

  function submit(): void {
    element().querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    register = jasmine.createSpy('register').and.returnValue(of({ id: 'u1' }));
    TestBed.configureTestingModule({
      imports: [RegisterPage, getTranslocoTestingModule()],
      providers: [provideRouter([]), { provide: AuthStore, useValue: { register } }],
    });
    spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
  });

  it('registers an attendee by default without sending the confirmation', () => {
    fillValidForm();

    submit();

    expect(register).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Passw0rd',
      role: 'ATTENDEE',
    });
  });

  it('lets the visitor sign up as an organizer', () => {
    fillValidForm();
    const organizer = element().querySelector<HTMLInputElement>('input[value="ORGANIZER"]');
    organizer?.click();

    submit();

    expect(register.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({ role: 'ORGANIZER' }),
    );
  });

  it('enforces the password policy and the confirmation match', () => {
    fillValidForm();
    type('#register-password', 'password');
    type('#register-confirm', 'different1');

    submit();

    expect(register).not.toHaveBeenCalled();
    expect(element().querySelector('#register-password-error')?.textContent).toContain(
      'Use at least one letter and one number.',
    );
    expect(element().querySelector('#register-confirm-error')?.textContent).toContain(
      'Passwords do not match.',
    );
  });

  it('shows EMAIL_TAKEN in the active language', () => {
    register.and.returnValue(throwError(() => new ApiError('EMAIL_TAKEN', 'taken', 409)));
    fillValidForm();

    submit();

    expect(element().querySelector('[role="alert"]')?.textContent).toContain(
      'An account with this email already exists.',
    );
  });
});
