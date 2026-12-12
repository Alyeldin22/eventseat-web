import { type Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/auth.guards';

/** Everything under /organizer requires the ORGANIZER or ADMIN role. */
export const ORGANIZER_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard('ORGANIZER', 'ADMIN')],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/organizer-dashboard-page').then((m) => m.OrganizerDashboardPage),
        title: 'EventSeat · Organizer',
      },
      {
        path: 'events/new',
        loadComponent: () => import('./pages/event-form-page').then((m) => m.EventFormPage),
        title: 'EventSeat · New event',
      },
      {
        path: 'events/:id/edit',
        loadComponent: () => import('./pages/event-form-page').then((m) => m.EventFormPage),
        title: 'EventSeat · Edit event',
      },
      {
        path: 'events/:id/check-in',
        loadComponent: () => import('./pages/check-in-page').then((m) => m.CheckInPage),
        title: 'EventSeat · Check-in',
      },
      {
        path: 'venues/new',
        loadComponent: () => import('./pages/venue-form-page').then((m) => m.VenueFormPage),
        title: 'EventSeat · New venue',
      },
    ],
  },
];
