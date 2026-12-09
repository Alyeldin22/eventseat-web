import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { authResponse, envelope } from '../../../testing/auth-fixtures';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';
import { AuthStore } from '../../core/auth/auth.store';
import { API_BASE_URL } from '../../core/config/api.config';
import { LanguageService } from '../../core/i18n/language.service';
import { AccountPage } from './account-page';

const BASE = 'http://api.test/api/v1';

describe('AccountPage', () => {
  beforeAll(() => registerLocaleData(localeAr, 'ar'));

  function render(): ComponentFixture<AccountPage> {
    TestBed.configureTestingModule({
      imports: [AccountPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AuthStore).login({ email: 'a@b.co', password: 'x' }).subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne(`${BASE}/auth/login`)
      .flush(envelope(authResponse('t', 'ORGANIZER')));
    const fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => TestBed.inject(LanguageService).use('en'));

  it('shows the signed-in user and their translated role', () => {
    const el = render().nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid=account-name]')?.textContent).toContain('Aly');
    expect(el.textContent).toContain('aly@example.com');
    expect(el.textContent).toContain('Organizer');
    expect(el.textContent).toContain('December 9, 2026');
  });

  it('formats dates for Arabic readers', () => {
    const fixture = render();
    TestBed.inject(LanguageService).use('ar');
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ديسمبر');
  });
});
