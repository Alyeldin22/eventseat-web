import { type Routes } from '@angular/router';

/** Every feature is lazy-loaded so the initial bundle stays small. */
export const routes: Routes = [
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
