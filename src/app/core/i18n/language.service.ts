import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { TranslocoService, type Translation } from '@jsverse/transloco';
import { catchError, type Observable, of } from 'rxjs';
import { LANGUAGE_STORAGE } from './language-storage';
import {
  DEFAULT_LANGUAGE,
  getLanguage,
  isLanguageCode,
  type LanguageCode,
  SUPPORTED_LANGUAGES,
} from './languages';

export const LANGUAGE_STORAGE_KEY = 'eventseat.lang';

/**
 * Single source of truth for the UI language. Keeps Transloco, `<html lang>`
 * and `<html dir>` in sync so Tailwind's logical utilities flip for Arabic.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(LANGUAGE_STORAGE);

  private readonly currentCode = signal<LanguageCode>(DEFAULT_LANGUAGE);

  readonly languages = SUPPORTED_LANGUAGES;
  readonly current = this.currentCode.asReadonly();
  readonly direction = computed(() => getLanguage(this.currentCode()).dir);
  readonly isRtl = computed(() => this.direction() === 'rtl');

  /** Picks the initial language and preloads its translations (used at bootstrap). */
  init(): Observable<Translation | null> {
    const code = this.resolveInitialLanguage();
    this.use(code);
    return this.transloco.load(code).pipe(catchError(() => of(null)));
  }

  use(code: LanguageCode): void {
    this.currentCode.set(code);
    const root = this.document.documentElement;
    root.lang = code;
    root.dir = getLanguage(code).dir;
    this.transloco.setActiveLang(code);
    this.storage.setItem(LANGUAGE_STORAGE_KEY, code);
  }

  private resolveInitialLanguage(): LanguageCode {
    const stored = this.storage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguageCode(stored)) {
      return stored;
    }
    const browser = this.document.defaultView?.navigator.language.slice(0, 2).toLowerCase();
    return isLanguageCode(browser) ? browser : DEFAULT_LANGUAGE;
  }
}
