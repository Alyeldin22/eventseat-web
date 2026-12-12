import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type CheckInResult, type CheckInSummary } from './check-in.models';

const checkInPath = (eventId: string) => `/events/${encodeURIComponent(eventId)}/check-in`;

@Injectable({ providedIn: 'root' })
export class CheckInApi {
  private readonly api = inject(ApiClient);

  /** `code` is a scanned QR payload or a typed short code. */
  checkIn(eventId: string, code: string): Observable<CheckInResult> {
    return this.api.post<CheckInResult>(checkInPath(eventId), { code });
  }

  summary(eventId: string): Observable<CheckInSummary> {
    return this.api.get<CheckInSummary>(checkInPath(eventId));
  }
}
