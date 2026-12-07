import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';
import { type KeyValueStorage, LANGUAGE_STORAGE } from './language-storage';
import { LANGUAGE_STORAGE_KEY, LanguageService } from './language.service';

class MemoryStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('LanguageService', () => {
  let storage: MemoryStorage;
  let documentRef: Document;

  function setup(): LanguageService {
    TestBed.configureTestingModule({
      imports: [getTranslocoTestingModule()],
      providers: [{ provide: LANGUAGE_STORAGE, useValue: storage }],
    });
    documentRef = TestBed.inject(DOCUMENT);
    return TestBed.inject(LanguageService);
  }

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  afterEach(() => {
    documentRef.documentElement.dir = 'ltr';
    documentRef.documentElement.lang = 'en';
  });

  it('switches to Arabic with right-to-left direction', () => {
    const service = setup();

    service.use('ar');

    expect(service.current()).toBe('ar');
    expect(service.isRtl()).toBeTrue();
    expect(documentRef.documentElement.dir).toBe('rtl');
    expect(documentRef.documentElement.lang).toBe('ar');
    expect(TestBed.inject(TranslocoService).getActiveLang()).toBe('ar');
  });

  it('switches back to English with left-to-right direction', () => {
    const service = setup();

    service.use('ar');
    service.use('en');

    expect(service.direction()).toBe('ltr');
    expect(documentRef.documentElement.dir).toBe('ltr');
  });

  it('persists the chosen language', () => {
    const service = setup();

    service.use('ar');

    expect(storage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });

  it('restores a stored language on init', () => {
    storage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    const service = setup();

    service.init().subscribe();

    expect(service.current()).toBe('ar');
    expect(documentRef.documentElement.dir).toBe('rtl');
  });

  it('ignores an unsupported stored value', () => {
    storage.setItem(LANGUAGE_STORAGE_KEY, 'xx');
    const service = setup();

    service.init().subscribe();

    expect(['en', 'ar']).toContain(service.current());
  });
});
