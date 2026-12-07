import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';

/**
 * Segmented EN | AR control. Each option is labelled in its own language and
 * script (`lang` attribute) so screen readers pronounce it correctly.
 */
@Component({
  selector: 'es-language-switcher',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *transloco="let t"
      role="group"
      class="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-sm shadow-sm"
      [attr.aria-label]="t('language.label')"
    >
      @for (language of languageService.languages; track language.code) {
        <button
          type="button"
          class="rounded-full px-3 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          [class]="
            languageService.current() === language.code
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          "
          [attr.lang]="language.code"
          [attr.aria-pressed]="languageService.current() === language.code"
          [attr.title]="t('language.switchTo', { name: language.nativeName })"
          (click)="languageService.use(language.code)"
        >
          {{ language.nativeName }}
        </button>
      }
    </div>
  `,
})
export class LanguageSwitcher {
  protected readonly languageService = inject(LanguageService);
}
