import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type Paged } from '../../../core/http/api.types';
import { type Ticket, type TicketQuery, type TicketWithQr } from './ticket.models';

@Injectable({ providedIn: 'root' })
export class TicketsApi {
  private readonly api = inject(ApiClient);

  mine(query: TicketQuery = {}): Observable<Paged<Ticket>> {
    const params: Record<string, string | number> = {};
    if (query.page) params['page'] = query.page;
    if (query.limit) params['limit'] = query.limit;
    if (query.status) params['status'] = query.status;
    if (query.eventId) params['eventId'] = query.eventId;
    return this.api.getPage<Ticket>('/tickets/mine', params);
  }

  get(id: string): Observable<TicketWithQr> {
    return this.api.get<TicketWithQr>(`/tickets/${encodeURIComponent(id)}`);
  }

  forBooking(bookingId: string): Observable<Ticket[]> {
    return this.api.get<Ticket[]>(`/bookings/${encodeURIComponent(bookingId)}/tickets`);
  }
}
