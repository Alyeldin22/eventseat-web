import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type JoinWaitlistRequest, type WaitlistEntry } from './waitlist.models';

const path = (eventId: string, suffix = '') =>
  `/events/${encodeURIComponent(eventId)}/waitlist${suffix}`;

@Injectable({ providedIn: 'root' })
export class WaitlistApi {
  private readonly api = inject(ApiClient);

  join(eventId: string, body: JoinWaitlistRequest): Observable<WaitlistEntry> {
    return this.api.post<WaitlistEntry>(path(eventId), body);
  }

  mine(eventId: string): Observable<WaitlistEntry> {
    return this.api.get<WaitlistEntry>(path(eventId, '/me'));
  }

  /** The API answers with the entry in its final (LEFT) state. */
  leave(eventId: string): Observable<WaitlistEntry> {
    return this.api.deleteReturning<WaitlistEntry>(path(eventId, '/me'));
  }

  /** Organizer view of the queue. */
  queue(eventId: string): Observable<WaitlistEntry[]> {
    return this.api.get<WaitlistEntry[]>(path(eventId));
  }
}
