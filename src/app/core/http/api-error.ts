import { type HttpErrorResponse } from '@angular/common/http';
import { isApiFailure } from './api.types';

/** Codes produced on the client when the server could not answer with an envelope. */
export const ClientErrorCode = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

/**
 * The only error type feature code sees from HTTP calls. `code` is the API's
 * stable error code, so the UI can show `translationKey` in any language.
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: unknown,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get translationKey(): string {
    return `errors.${this.code}`;
  }

  static fromHttpError(error: HttpErrorResponse): ApiError {
    if (error.status === 0) {
      return new ApiError(ClientErrorCode.NETWORK_ERROR, 'The server could not be reached', 0);
    }
    if (isApiFailure(error.error)) {
      const { code, message, details, requestId } = error.error.error;
      return new ApiError(code, message, error.status, details, requestId);
    }
    return new ApiError(ClientErrorCode.UNKNOWN_ERROR, error.message, error.status);
  }
}

/** Translation key for any error a store catches (non-API errors become UNKNOWN_ERROR). */
export function errorKeyOf(error: unknown): string {
  return error instanceof ApiError
    ? error.translationKey
    : `errors.${ClientErrorCode.UNKNOWN_ERROR}`;
}
