import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient, type QueryParams } from '../../../core/http/api-client';
import { type Paged } from '../../../core/http/api.types';
import {
  type CreateEventRequest,
  type EventDetails,
  type EventListQuery,
  type EventSummary,
  type MyEventsQuery,
  type UpdateEventRequest,
} from './event.models';

const path = (id: string, action = '') => `/events/${encodeURIComponent(id)}${action}`;

@Injectable({ providedIn: 'root' })
export class EventsApi {
  private readonly api = inject(ApiClient);

  list(query: EventListQuery): Observable<Paged<EventSummary>> {
    const params: QueryParams = {};
    if (query.q) params['q'] = query.q;
    if (query.categories?.length) params['category'] = query.categories.join(',');
    if (query.city) params['city'] = query.city;
    if (query.sort) params['sort'] = query.sort;
    if (query.page) params['page'] = query.page;
    if (query.limit) params['limit'] = query.limit;
    return this.api.getPage<EventSummary>('/events', params);
  }

  mine(query: MyEventsQuery = {}): Observable<Paged<EventSummary>> {
    const params: QueryParams = {};
    if (query.q) params['q'] = query.q;
    if (query.statuses?.length) params['status'] = query.statuses.join(',');
    if (query.page) params['page'] = query.page;
    if (query.limit) params['limit'] = query.limit;
    return this.api.getPage<EventSummary>('/events/mine', params);
  }

  details(id: string): Observable<EventDetails> {
    return this.api.get<EventDetails>(path(id));
  }

  create(body: CreateEventRequest): Observable<EventSummary> {
    return this.api.post<EventSummary>('/events', body);
  }

  update(id: string, body: UpdateEventRequest): Observable<EventSummary> {
    return this.api.patch<EventSummary>(path(id), body);
  }

  publish(id: string): Observable<EventSummary> {
    return this.api.post<EventSummary>(path(id, '/publish'), {});
  }

  cancel(id: string): Observable<EventSummary> {
    return this.api.post<EventSummary>(path(id, '/cancel'), {});
  }

  remove(id: string): Observable<void> {
    return this.api.delete(path(id));
  }
}
