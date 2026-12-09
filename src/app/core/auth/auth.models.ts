/** Mirrors eventseat-api/src/modules/users/user.types.ts */
export type Role = 'ADMIN' | 'ORGANIZER' | 'ATTENDEE';

export type SelfServiceRole = Exclude<Role, 'ADMIN'>;

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

/** Body of every successful register / login / refresh. The refresh token stays in an httpOnly cookie. */
export interface AuthResponse {
  user: User;
  accessToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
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

/** `unknown` until the startup session check has answered. */
export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';
