/** Mirrors eventseat-api/src/modules/users/user.types.ts. */
export type Role = 'ADMIN' | 'ORGANIZER' | 'ATTENDEE';

/** Roles a visitor can choose when signing up (ADMIN is granted by an admin). */
export const SELF_SERVICE_ROLES = ['ATTENDEE', 'ORGANIZER'] as const satisfies readonly Role[];
export type SelfServiceRole = (typeof SELF_SERVICE_ROLES)[number];

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

/** Body of register / login / refresh. The refresh token itself stays in an httpOnly cookie. */
export interface AuthSessionResponse {
  user: User;
  accessToken: string;
  accessTokenExpiresAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: SelfServiceRole;
}

export interface SignOutResponse {
  signedOut: true;
  sessionsRevoked?: number;
}

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';
