import { HttpContextToken } from '@angular/common/http';

/** Set on requests that must never carry the access token or trigger a refresh (login, refresh...). */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

/** Marks a request that is already a retry after refreshing, so it is never retried twice. */
export const AUTH_RETRIED = new HttpContextToken<boolean>(() => false);
