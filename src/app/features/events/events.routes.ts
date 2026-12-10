import { type Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guards';

export const EVENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/event-list-page').then((m) => m.EventListPage),
    title: 'EventSeat · Events',
  },
  {
    path: ':id/book',
    canActivate: [authGuard],
    loadComponent: () =>
      import('../bookings/pages/seat-selection-page').then((m) => m.SeatSelectionPage),
    title: 'EventSeat · Choose seats',
  },
  {
    path: ':id',
    loadComponent: () => import('./pages/event-details-page').then((m) => m.EventDetailsPage),
    title: 'EventSeat · Event',
  },
];
