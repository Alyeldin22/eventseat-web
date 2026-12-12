import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { type AppNotification } from '../data-access/notification.models';
import { NotificationsStore } from '../data-access/notifications.store';
import { NotificationItem } from './notification-item';

/** How many notifications the header panel shows; the page shows the rest. */
const PANEL_SIZE = 6;

/** Header bell with the unread badge and a panel of the newest notifications. */
@Component({
  selector: 'es-notification-bell',
  imports: [TranslocoDirective, RouterLink, DecimalPipe, NotificationItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="relative" #root>
      <button
        type="button"
        class="relative grid size-9 place-items-center rounded-full hover:bg-slate-100"
        [attr.aria-label]="
          store.unread()
            ? t('notifications.bellUnread', { count: store.unread() })
            : t('notifications.bell')
        "
        aria-haspopup="true"
        [attr.aria-expanded]="open()"
        aria-controls="notification-panel"
        data-testid="bell"
        (click)="toggle()"
      >
        <span aria-hidden="true">🔔</span>
        @if (store.unread()) {
          <span
            class="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-rose-600 px-1 text-center text-[11px] font-bold leading-5 text-white"
            aria-hidden="true"
            data-testid="unread-badge"
            >{{
              store.unread() > 99 ? '99+' : (store.unread() | number: '1.0-0' : language.current())
            }}</span
          >
        }
      </button>

      @if (open()) {
        <div
          id="notification-panel"
          class="absolute end-0 z-20 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
          role="region"
          [attr.aria-label]="t('notifications.title')"
          data-testid="notification-panel"
        >
          <div class="flex items-center justify-between border-b border-slate-100 px-4 py-2">
            <h2 class="text-sm font-semibold">{{ t('notifications.title') }}</h2>
            @if (store.unread()) {
              <button
                type="button"
                class="text-xs font-medium text-indigo-700 hover:underline"
                data-testid="mark-all-read"
                (click)="store.markAllRead()"
              >
                {{ t('notifications.markAllRead') }}
              </button>
            }
          </div>
          @if (store.isEmpty()) {
            <p class="px-4 py-6 text-center text-sm text-slate-500">
              {{ t('notifications.empty') }}
            </p>
          }
          <ul class="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            @for (n of store.items().slice(0, panelSize); track n.id) {
              <li><es-notification-item [notification]="n" (opened)="openItem($event)" /></li>
            }
          </ul>
          <a
            routerLink="/notifications"
            class="block border-t border-slate-100 px-4 py-2 text-center text-sm font-medium text-indigo-700 hover:bg-slate-50"
            (click)="open.set(false)"
            >{{ t('notifications.seeAll') }}</a
          >
        </div>
      }
    </div>
  `,
})
export class NotificationBell {
  protected readonly store = inject(NotificationsStore);
  protected readonly language = inject(LanguageService);
  protected readonly open = signal(false);
  protected readonly panelSize = PANEL_SIZE;
  private readonly root = viewChild<ElementRef<HTMLElement>>('root');

  protected toggle(): void {
    this.open.update((value) => !value);
  }

  protected openItem(notification: AppNotification): void {
    this.store.markRead(notification);
    this.open.set(false);
  }

  /** Closes on Escape or a click outside, like any menu. */
  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const root = this.root()?.nativeElement;
    if (this.open() && root && !root.contains(event.target as Node)) this.open.set(false);
  }
}
