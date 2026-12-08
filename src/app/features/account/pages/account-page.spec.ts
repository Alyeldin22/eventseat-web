import { signal, type WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { type User } from '../../../core/auth/auth.models';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { AccountPage } from './account-page';

const user: User = {
  id: 'u1',
  email: 'alice@example.com',
  name: 'Alice',
  role: 'ORGANIZER',
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
};

describe('AccountPage', () => {
  let fixture: ComponentFixture<AccountPage>;
  let store: {
    user: WritableSignal<User | null>;
    logout: jasmine.Spy;
    logoutEverywhere: jasmine.Spy;
  };
  let router: Router;
  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    store = {
      user: signal<User | null>(user),
      logout: jasmine.createSpy('logout').and.returnValue(of(undefined)),
      logoutEverywhere: jasmine.createSpy('logoutEverywhere').and.returnValue(of(2)),
    };
    TestBed.configureTestingModule({
      imports: [AccountPage, getTranslocoTestingModule()],
      providers: [provideRouter([]), { provide: AuthStore, useValue: store }],
    });
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(LanguageService).use('en'));

  it('shows the profile with a translated role', () => {
    expect(element().textContent).toContain('Alice');
    expect(element().querySelector('[data-testid="role"]')?.textContent?.trim()).toBe('Organizer');
  });

  it('translates the role into Arabic', () => {
    TestBed.inject(LanguageService).use('ar');
    fixture.detectChanges();

    expect(element().querySelector('[data-testid="role"]')?.textContent?.trim()).toBe('منظِّم');
  });

  it('signs out and goes home', () => {
    const [signOut] = Array.from(element().querySelectorAll('button'));
    signOut?.click();

    expect(store.logout).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('signs out everywhere and goes to login', () => {
    const buttons = Array.from(element().querySelectorAll('button'));
    buttons[1]?.click();

    expect(store.logoutEverywhere).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/auth/login');
  });
});
