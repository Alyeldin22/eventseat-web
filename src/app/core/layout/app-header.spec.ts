import { computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';
import { type AuthStatus, type Role, type User } from '../auth/auth.models';
import { AuthStore } from '../auth/auth.store';
import { AppHeader } from './app-header';

function fakeStore() {
  const status = signal<AuthStatus>('anonymous');
  const user = signal<User | null>(null);
  return {
    status,
    user,
    hasRole: (...roles: Role[]) => {
      const role = user()?.role;
      return role !== undefined && roles.includes(role);
    },
    isAuthenticated: computed(() => status() === 'authenticated'),
    logout: jasmine.createSpy('logout').and.returnValue(of(undefined)),
    signIn(role: Role) {
      user.set({
        id: 'u1',
        email: 'alice@example.com',
        name: 'Alice',
        role,
        createdAt: '',
        updatedAt: '',
      });
      status.set('authenticated');
    },
  };
}

describe('AppHeader', () => {
  let fixture: ComponentFixture<AppHeader>;
  let store: ReturnType<typeof fakeStore>;
  const area = (): string =>
    (fixture.nativeElement as HTMLElement).querySelector('[data-testid="account-area"]')
      ?.textContent ?? '';

  beforeEach(() => {
    store = fakeStore();
    TestBed.configureTestingModule({
      imports: [AppHeader, getTranslocoTestingModule()],
      providers: [provideRouter([]), { provide: AuthStore, useValue: store }],
    });
    fixture = TestBed.createComponent(AppHeader);
  });

  it('offers sign in and registration to anonymous visitors', () => {
    fixture.detectChanges();

    expect(area()).toContain('Sign in');
    expect(area()).toContain('Create account');
  });

  it('renders nothing in the account area until the session check finishes', () => {
    store.status.set('unknown');
    fixture.detectChanges();

    expect(area().trim()).toBe('');
  });

  it('shows the user and hides the organizer link from attendees', () => {
    store.signIn('ATTENDEE');
    fixture.detectChanges();

    expect(area()).toContain('Alice');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="organizer-link"]'),
    ).toBeNull();
  });

  it('shows the organizer link to organizers', () => {
    store.signIn('ORGANIZER');
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="organizer-link"]'),
    ).not.toBeNull();
  });

  it('signs out and goes home', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    store.signIn('ATTENDEE');
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[data-testid="account-area"] button')
      ?.click();

    expect(store.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
