import { DOCUMENT } from '@angular/common';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { LanguageService } from '../../../core/i18n/language.service';
import { LanguageSwitcher } from './language-switcher';

describe('LanguageSwitcher', () => {
  let fixture: ComponentFixture<LanguageSwitcher>;
  let documentRef: Document;

  const buttons = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('button'));

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LanguageSwitcher, getTranslocoTestingModule()],
    });
    documentRef = TestBed.inject(DOCUMENT);
    TestBed.inject(LanguageService).use('en');
    fixture = TestBed.createComponent(LanguageSwitcher);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.inject(LanguageService).use('en');
  });

  it('renders one button per supported language', () => {
    expect(buttons().map((button) => button.textContent?.trim())).toEqual(['English', 'العربية']);
  });

  it('marks the active language as pressed', () => {
    expect(buttons()[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons()[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('switches the document to right-to-left when Arabic is chosen', () => {
    buttons()[1].click();
    fixture.detectChanges();

    expect(documentRef.documentElement.dir).toBe('rtl');
    expect(buttons()[1].getAttribute('aria-pressed')).toBe('true');
  });
});
