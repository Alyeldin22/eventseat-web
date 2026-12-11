import { translations } from '../../../testing/transloco-testing';

type Tree = Record<string, unknown>;

function flattenKeys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null ? flattenKeys(value as Tree, path) : [path];
  });
}

const ERROR_CODES = [
  'VALIDATION_ERROR',
  'MALFORMED_JSON',
  'PAYLOAD_TOO_LARGE',
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'INVALID_CREDENTIALS',
  'TOKEN_EXPIRED',
  'INVALID_TOKEN',
  'REFRESH_TOKEN_REUSED',
  'EMAIL_ALREADY_REGISTERED',
  'TOO_MANY_REQUESTS',
  'FORBIDDEN',
  'NOT_FOUND',
  'ROUTE_NOT_FOUND',
  'CONFLICT',
  'INVALID_STATUS_TRANSITION',
  'EVENT_NOT_EDITABLE',
  'EVENT_SCHEDULE_CONFLICT',
  'VENUE_IN_USE',
  'EVENT_NOT_BOOKABLE',
  'SEATS_UNAVAILABLE',
  'HOLD_LIMIT_EXCEEDED',
  'HOLD_ALREADY_ACTIVE',
  'BOOKING_EXPIRED',
  'BOOKING_NOT_CANCELLABLE',
  'WAITLIST_ALREADY_JOINED',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
  'NETWORK_ERROR',
  'UNKNOWN_ERROR',
];

describe('translation files', () => {
  const enKeys = flattenKeys(translations.en).sort();
  const arKeys = flattenKeys(translations.ar).sort();

  it('Arabic and English define exactly the same keys', () => {
    expect(arKeys.filter((key) => !enKeys.includes(key))).toEqual([]);
    expect(enKeys.filter((key) => !arKeys.includes(key))).toEqual([]);
  });

  it('translate every API and client error code', () => {
    for (const code of ERROR_CODES) {
      expect(enKeys).toContain(`errors.${code}`);
    }
  });
});
