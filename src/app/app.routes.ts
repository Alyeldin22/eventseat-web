import { type Routes } from '@angular/router';

/** Every feature is lazy-loaded so the initial bundle stays small. */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
    title: 'EventSeat',
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
    title: 'EventSeat · 404',
  },
];
