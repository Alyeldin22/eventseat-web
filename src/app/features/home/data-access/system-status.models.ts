/** Mirrors eventseat-api/src/modules/health/health.types.ts */
export interface DependencyCheck {
  status: 'up' | 'down';
  latencyMs?: number;
  error?: string;
}

export interface ReadinessReport {
  status: 'ready' | 'not_ready';
  checks: { database: DependencyCheck };
  timestamp: string;
}

export type SystemStatus = 'idle' | 'loading' | 'up' | 'down';
