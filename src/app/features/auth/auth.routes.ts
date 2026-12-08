import { type Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage),
    title: 'EventSeat · Sign in',
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register-page').then((m) => m.RegisterPage),
    title: 'EventSeat · Create account',
  },
];
