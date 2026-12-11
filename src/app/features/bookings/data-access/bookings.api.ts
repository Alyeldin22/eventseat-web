import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient, type WithMeta } from '../../../core/http/api-client';
import { type Paged } from '../../../core/http/api.types';
import {
  type BestSeatsQuery,
  type BestSeatsResult,
  type Booking,
  type BookingStatus,
  type HoldSeatsRequest,
  type SeatAvailability,
  type Timed,
} from './booking.models';

const bookingPath = (id: string, action = '') => `/bookings/${encodeURIComponent(id)}${action}`;

function timed<T>({ data, meta }: WithMeta<T>): Timed<T> {
  const serverTime = meta['serverTime'];
  return { value: data, serverTime: typeof serverTime === 'string' ? serverTime : null };
}

@Injectable({ providedIn: 'root' })
export class BookingsApi {
  private readonly api = inject(ApiClient);

  availability(eventId: string): Observable<Timed<SeatAvailability>> {
    return this.api
      .getWithMeta<SeatAvailability>(`/events/${encodeURIComponent(eventId)}/seats`)
      .pipe(map(timed));
  }

  /** Suggested blocks of adjacent seats for a group, best first. Advice only: nothing is held. */
  bestSeats(eventId: string, query: BestSeatsQuery): Observable<BestSeatsResult> {
    const params: Record<string, string | number> = { quantity: query.quantity };
    if (query.categories?.length) params['category'] = query.categories.join(',');
    if (query.maxPrice !== undefined) params['maxPrice'] = query.maxPrice;
    if (query.limit) params['limit'] = query.limit;
    return this.api.get<BestSeatsResult>(
      `/events/${encodeURIComponent(eventId)}/best-seats`,
      params,
    );
  }

  hold(request: HoldSeatsRequest): Observable<Timed<Booking>> {
    return this.api.postWithMeta<Booking>('/bookings', request).pipe(map(timed));
  }

  get(id: string): Observable<Timed<Booking>> {
    return this.api.getWithMeta<Booking>(bookingPath(id)).pipe(map(timed));
  }

  confirm(id: string): Observable<Timed<Booking>> {
    return this.api.postWithMeta<Booking>(bookingPath(id, '/confirm'), {}).pipe(map(timed));
  }

  cancel(id: string): Observable<Timed<Booking>> {
    return this.api.postWithMeta<Booking>(bookingPath(id, '/cancel'), {}).pipe(map(timed));
  }

  mine(
    query: { page?: number; limit?: number; statuses?: BookingStatus[] } = {},
  ): Observable<Paged<Booking>> {
    const params: Record<string, string | number> = {};
    if (query.page) params['page'] = query.page;
    if (query.limit) params['limit'] = query.limit;
    if (query.statuses?.length) params['status'] = query.statuses.join(',');
    return this.api.getPage<Booking>('/bookings/mine', params);
  }
}
