import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type ApiSuccess } from '../../../core/http/api.types';
import { type AppNotification } from './notification.models';

export interface NotificationFeed {
  items: AppNotification[];
  unread: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly api = inject(ApiClient);
  private readonly http = inject(HttpClient);

  /** The newest notifications with the unread count (`meta.unread`). */
  feed(limit: number, unreadOnly = false): Observable<NotificationFeed> {
    const params: Record<string, string | number> = { limit };
    if (unreadOnly) params['unread'] = 'true';
    return this.http
      .get<ApiSuccess<AppNotification[]>>(this.api.url('/notifications'), { params })
      .pipe(
        map((response) => ({
          items: response.data,
          unread: typeof response.meta?.['unread'] === 'number' ? response.meta['unread'] : 0,
        })),
      );
  }

  markRead(id: string): Observable<AppNotification> {
    return this.api.post<AppNotification>(`/notifications/${encodeURIComponent(id)}/read`, {});
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.api.post<{ updated: number }>('/notifications/read-all', {});
  }
}
