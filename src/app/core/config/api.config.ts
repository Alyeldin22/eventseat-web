import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Base URL of the EventSeat API, e.g. `http://localhost:4000/api/v1`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});
