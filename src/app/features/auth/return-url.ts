/**
 * Only same-app paths are allowed as a post-login redirect, so a crafted link
 * like `/auth/login?returnUrl=https://evil.example` cannot bounce users away.
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return '/';
  }
  return value.startsWith('/auth/') ? '/' : value;
}
