import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient, type QueryParams } from '../../../core/http/api-client';
import { type Paged } from '../../../core/http/api.types';
import {
  type CreateVenueRequest,
  type LayoutConfig,
  type Venue,
  type VenueLayoutPreview,
  type VenueListQuery,
  type VenueSummary,
} from './venue.models';

@Injectable({ providedIn: 'root' })
export class VenuesApi {
  private readonly api = inject(ApiClient);

  list(query: VenueListQuery = {}): Observable<Paged<VenueSummary>> {
    const params: QueryParams = {};
    if (query.q) params['q'] = query.q;
    if (query.city) params['city'] = query.city;
    if (query.mine) params['mine'] = 'true';
    if (query.page) params['page'] = query.page;
    if (query.limit) params['limit'] = query.limit;
    return this.api.getPage<VenueSummary>('/venues', params);
  }

  get(id: string): Observable<Venue> {
    return this.api.get<Venue>(`/venues/${encodeURIComponent(id)}`);
  }

  create(body: CreateVenueRequest): Observable<Venue> {
    return this.api.post<Venue>('/venues', body);
  }

  preview(layout: LayoutConfig): Observable<VenueLayoutPreview> {
    return this.api.post<VenueLayoutPreview>('/venues/preview', layout);
  }
}
