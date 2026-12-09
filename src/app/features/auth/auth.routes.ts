import { type Routes } from '@angular/router';
import { guestGuard } from '../../core/auth/auth.guards';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage),
    title: 'EventSeat · Sign in',
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register-page').then((m) => m.RegisterPage),
    title: 'EventSeat · Create account',
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];
