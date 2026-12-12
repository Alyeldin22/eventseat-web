import { type Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guards';

/** The signed-in holder's tickets. */
export const TICKETS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/my-tickets-page').then((m) => m.MyTicketsPage),
        title: 'EventSeat · My tickets',
      },
      {
        path: ':id',
        loadComponent: () => import('./pages/ticket-page').then((m) => m.TicketPage),
        title: 'EventSeat · Ticket',
      },
    ],
  },
];
