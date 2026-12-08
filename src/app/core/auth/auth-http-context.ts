import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Marks requests the auth interceptor must leave alone: the auth endpoints
 * themselves never carry a Bearer token and never trigger a refresh-and-retry
 * (otherwise a failing refresh would recurse).
 */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

export function skipAuth(): HttpContext {
  return new HttpContext().set(SKIP_AUTH, true);
}
