import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../../../core/http/api-client';
import { type ReadinessReport } from './system-status.models';

@Injectable({ providedIn: 'root' })
export class SystemStatusApi {
  private readonly api = inject(ApiClient);

  readiness(): Observable<ReadinessReport> {
    return this.api.get<ReadinessReport>('/health/ready');
  }
}
