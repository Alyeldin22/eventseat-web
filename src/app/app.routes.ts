import { type Routes } from '@angular/router';
import { guestGuard } from './core/auth/auth.guards';

/** Every feature is lazy-loaded so the initial bundle stays small. */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
    title: 'EventSeat',
  },
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
    title: 'EventSeat · 404',
  },
];
