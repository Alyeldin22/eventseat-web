import { type Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guards';

/** Everything under /bookings belongs to the signed-in user. */
export const BOOKINGS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/my-bookings-page').then((m) => m.MyBookingsPage),
        title: 'EventSeat · My bookings',
      },
      {
        path: ':id',
        loadComponent: () => import('./pages/booking-page').then((m) => m.BookingPage),
        title: 'EventSeat · Booking',
      },
    ],
  },
];
