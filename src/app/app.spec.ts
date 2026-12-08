import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { getTranslocoTestingModule } from '../testing/transloco-testing';
import { App } from './app';
import { LanguageService } from './core/i18n/language.service';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App, getTranslocoTestingModule()],
      // The header reads the AuthStore, whose API client needs HttpClient.
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(LanguageService).use('en'));

  it('renders the translated shell', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('header')?.textContent).toContain('EventSeat');
    expect(element.querySelector('main#main')).not.toBeNull();
    expect(element.querySelector('es-language-switcher')).not.toBeNull();
  });

  it('re-renders in Arabic when the language changes', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    TestBed.inject(LanguageService).use('ar');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('footer')?.textContent).toContain(
      'إيفنت سيت',
    );
  });
});
