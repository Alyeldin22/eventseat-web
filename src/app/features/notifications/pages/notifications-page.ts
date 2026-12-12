import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NotificationItem } from '../components/notification-item';
import { NotificationsStore } from '../data-access/notifications.store';

@Component({
  selector: 'es-notifications-page',
  imports: [TranslocoDirective, NotificationItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *transloco="let t" class="mx-auto max-w-2xl space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-bold tracking-tight">{{ t('notifications.title') }}</h1>
        @if (store.unread()) {
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
            data-testid="page-mark-all-read"
            (click)="store.markAllRead()"
          >
            {{ t('notifications.markAllRead') }}
          </button>
        }
      </header>

      @if (store.isEmpty()) {
        <p
          class="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-600"
          data-testid="empty"
        >
          {{ t('notifications.empty') }}
        </p>
      }

      @if (store.items().length) {
        <ul
          class="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          aria-live="polite"
        >
          @for (n of store.items(); track n.id) {
            <li><es-notification-item [notification]="n" (opened)="store.markRead($event)" /></li>
          }
        </ul>
      }
      <p class="text-xs text-slate-500">{{ t('notifications.retention') }}</p>
    </section>
  `,
})
export class NotificationsPage {
  protected readonly store = inject(NotificationsStore);

  constructor() {
    this.store.reload();
  }
}
