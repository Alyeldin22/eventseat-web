import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { type AppNotification, viewOf } from '../data-access/notification.models';

const ICONS: Record<string, string> = {
  BOOKING_CONFIRMED: '🎟️',
  BOOKING_CANCELLED: '↩️',
  HOLD_EXPIRED: '⏱️',
  WAITLIST_OFFER: '🔔',
  TICKET_CHECKED_IN: '✅',
};

/** One notification: translated message, relative link and read state. */
@Component({
  selector: 'es-notification-item',
  imports: [TranslocoDirective, RouterLink, DatePipe],
  providers: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      *transloco="let t"
      [routerLink]="view().link"
      class="flex gap-3 px-4 py-3 hover:bg-slate-50"
      [class.bg-indigo-50]="!notification().readAt"
      [attr.data-testid]="'notification-' + notification().id"
      [attr.data-unread]="!notification().readAt"
      (click)="opened.emit(notification())"
    >
      <span aria-hidden="true" class="text-lg leading-6">{{ icon() }}</span>
      <span class="min-w-0 flex-1">
        <span class="block text-sm text-slate-800">{{ t(view().key, params()) }}</span>
        <time class="block text-xs text-slate-500" [attr.datetime]="notification().createdAt">{{
          notification().createdAt | date: 'short' : undefined : language.current()
        }}</time>
      </span>
      @if (!notification().readAt) {
        <span class="mt-2 size-2 shrink-0 rounded-full bg-indigo-600">
          <span class="sr-only">{{ t('notifications.unread') }}</span>
        </span>
      }
    </a>
  `,
})
export class NotificationItem {
  readonly notification = input.required<AppNotification>();
  readonly opened = output<AppNotification>();

  protected readonly language = inject(LanguageService);
  private readonly datePipe = inject(DatePipe);

  protected readonly view = computed(() => viewOf(this.notification()));
  protected readonly icon = computed(() => ICONS[this.notification().type] ?? '•');
  /** Instants become local times in the reader's language. */
  protected readonly params = computed(() => {
    const params = { ...this.view().params };
    const expires = params['offerExpiresAt'];
    if (typeof expires === 'string' && expires) {
      params['offerExpiresAt'] =
        this.datePipe.transform(expires, 'shortTime', undefined, this.language.current()) ??
        expires;
    }
    return params;
  });
}
