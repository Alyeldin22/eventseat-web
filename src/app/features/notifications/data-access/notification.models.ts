/** Mirrors eventseat-api/src/modules/notifications/notification.types.ts. */
export const NOTIFICATION_TYPES = [
  'BOOKING_CONFIRMED',
  'BOOKING_CANCELLED',
  'HOLD_EXPIRED',
  'WAITLIST_OFFER',
  'TICKET_CHECKED_IN',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationData = Record<string, string | number | boolean | null>;

export interface AppNotification {
  id: string;
  type: NotificationType;
  data: NotificationData;
  readAt: string | null;
  createdAt: string;
}

/** How one notification reads and where it leads. */
export interface NotificationView {
  /** `notifications.types.<TYPE>` */
  key: string;
  /** Parameters for the message; instants stay ISO strings for the page to format. */
  params: Record<string, string | number>;
  /** Router commands for the item, or null when there is nothing to open. */
  link: string[] | null;
}

const text = (data: NotificationData, key: string): string => {
  const value = data[key];
  return typeof value === 'string' ? value : '';
};
const count = (data: NotificationData, key: string): number => {
  const value = data[key];
  return typeof value === 'number' ? value : 0;
};

/**
 * Maps a stored notification (a type plus plain parameters) to a
 * translation key, its parameters and a link. Unknown types still render,
 * so an older client never breaks on a newer server.
 */
export function viewOf(notification: AppNotification): NotificationView {
  const { data } = notification;
  const eventTitle = text(data, 'eventTitle');
  switch (notification.type) {
    case 'BOOKING_CONFIRMED':
    case 'BOOKING_CANCELLED':
      return {
        key: `notifications.types.${notification.type}`,
        params: { eventTitle, seats: count(data, 'seats') },
        link: text(data, 'bookingId') ? ['/bookings', text(data, 'bookingId')] : null,
      };
    case 'HOLD_EXPIRED':
      return {
        key: 'notifications.types.HOLD_EXPIRED',
        params: { eventTitle },
        link: text(data, 'eventId') ? ['/events', text(data, 'eventId'), 'book'] : null,
      };
    case 'WAITLIST_OFFER':
      return {
        key: 'notifications.types.WAITLIST_OFFER',
        params: {
          eventTitle,
          quantity: count(data, 'quantity'),
          offerExpiresAt: text(data, 'offerExpiresAt'),
        },
        link: text(data, 'eventId') ? ['/events', text(data, 'eventId'), 'book'] : null,
      };
    case 'TICKET_CHECKED_IN':
      return {
        key: 'notifications.types.TICKET_CHECKED_IN',
        params: { eventTitle, row: text(data, 'row'), number: count(data, 'number') },
        link: text(data, 'ticketId') ? ['/tickets', text(data, 'ticketId')] : null,
      };
    default:
      return { key: 'notifications.types.UNKNOWN', params: {}, link: null };
  }
}
