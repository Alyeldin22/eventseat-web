/**
 * Only same-app paths are allowed as post-login redirects. Rejects absolute
 * URLs, protocol-relative `//evil.com` and backslash tricks (open redirect).
 */
export function safeReturnUrl(candidate: unknown, fallback = '/'): string {
  if (typeof candidate !== 'string' || !candidate.startsWith('/')) {
    return fallback;
  }
  if (candidate.startsWith('//') || candidate.startsWith('/\\') || candidate.includes('://')) {
    return fallback;
  }
  return candidate;
}
