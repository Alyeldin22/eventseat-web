import { type Routes } from '@angular/router';

export const EVENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/event-list-page').then((m) => m.EventListPage),
    title: 'EventSeat · Events',
  },
  {
    path: ':id',
    loadComponent: () => import('./pages/event-details-page').then((m) => m.EventDetailsPage),
    title: 'EventSeat · Event',
  },
];
