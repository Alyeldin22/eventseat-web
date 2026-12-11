import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type PriceQuote } from './pricing.models';

@Injectable({ providedIn: 'root' })
export class PricingApi {
  private readonly api = inject(ApiClient);

  /** Live prices; never cached by the API. */
  quote(eventId: string): Observable<PriceQuote> {
    return this.api.get<PriceQuote>(`/events/${encodeURIComponent(eventId)}/pricing`);
  }
}
