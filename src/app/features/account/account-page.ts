import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../core/auth/auth.store';
import { LanguageService } from '../../core/i18n/language.service';

@Component({
  selector: 'es-account-page',
  imports: [TranslocoDirective, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.user(); as user) {
      <section
        *transloco="let t"
        class="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <h1 class="text-2xl font-bold">{{ t('account.title') }}</h1>
        <dl class="mt-6 divide-y divide-slate-100 text-sm">
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-slate-600">{{ t('account.name') }}</dt>
            <dd class="font-medium" data-testid="account-name">{{ user.name }}</dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-slate-600">{{ t('account.email') }}</dt>
            <dd class="font-medium" dir="ltr">{{ user.email }}</dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-slate-600">{{ t('account.role') }}</dt>
            <dd>
              <span
                class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
                >{{ t('roles.' + user.role) }}</span
              >
            </dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-slate-600">{{ t('account.memberSince') }}</dt>
            <dd class="font-medium">
              {{ user.createdAt | date: 'longDate' : undefined : language.current() }}
            </dd>
          </div>
        </dl>
      </section>
    }
  `,
})
export class AccountPage {
  protected readonly store = inject(AuthStore);
  protected readonly language = inject(LanguageService);
}
