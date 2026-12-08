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
  'FORBIDDEN',
  'INVALID_CREDENTIALS',
  'EMAIL_TAKEN',
  'TOKEN_EXPIRED',
  'TOKEN_INVALID',
  'REFRESH_TOKEN_REUSED',
  'NOT_FOUND',
  'ROUTE_NOT_FOUND',
  'CONFLICT',
  'TOO_MANY_REQUESTS',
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
