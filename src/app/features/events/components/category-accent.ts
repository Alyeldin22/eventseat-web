import { type EventCategory } from '../data-access/event.models';

/** Placeholder artwork per category when an event has no image. */
const ACCENTS: Record<EventCategory, string> = {
  CONCERT: 'bg-gradient-to-br from-fuchsia-500 to-indigo-600',
  THEATER: 'bg-gradient-to-br from-rose-500 to-amber-500',
  SPORTS: 'bg-gradient-to-br from-emerald-500 to-teal-700',
  CONFERENCE: 'bg-gradient-to-br from-sky-500 to-blue-700',
  COMEDY: 'bg-gradient-to-br from-yellow-400 to-orange-500',
  FESTIVAL: 'bg-gradient-to-br from-pink-500 to-purple-700',
  OTHER: 'bg-gradient-to-br from-slate-500 to-slate-700',
};

export function categoryAccent(category: EventCategory): string {
  return ACCENTS[category];
}
