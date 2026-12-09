import { type AuthResponse, type Role } from '../app/core/auth/auth.models';

/** A successful auth response as the API would send it. */
export function authResponse(token = 'access-1', role: Role = 'ATTENDEE'): AuthResponse {
  return {
    user: {
      id: 'u1',
      email: 'aly@example.com',
      name: 'Aly',
      role,
      createdAt: '2026-12-09T10:00:00.000Z',
    },
    accessToken: token,
    expiresIn: 900,
  };
}

export const envelope = <T>(data: T) => ({ success: true as const, data });

export const failure = (code: string) => ({
  success: false as const,
  error: { code, message: code },
});
