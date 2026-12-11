import { type AbstractControl, type ValidationErrors, type ValidatorFn } from '@angular/forms';
import { toMajorUnits, toMinorUnits } from '../../../shared/format/money';
import {
  type CreateEventRequest,
  type Currency,
  type EventCategory,
  type EventSummary,
  type EventWriteRequest,
} from '../../events/data-access/event.models';
import {
  type StrategyFormValue,
  toStrategyConfig,
  toStrategyFormValue,
} from './pricing-strategy-form';

/** Raw value of the organizer event form (prices in major units, dates as datetime-local). */
export interface EventFormValue {
  title: string;
  description: string;
  category: EventCategory;
  venueId: string;
  startsAt: string;
  endsAt: string;
  currency: Currency;
  standardPrice: number | null;
  premiumPrice: number | null;
  vipPrice: number | null;
  accessiblePrice: number | null;
  strategy: StrategyFormValue;
  tags: string;
  imageUrl: string;
  publish: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO instant → `YYYY-MM-DDTHH:mm` in the browser's time zone, for `<input type=datetime-local>`. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value (local time) → ISO instant for the API. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

/** "Jazz, live ,jazz" → ["jazz", "live"]. */
export function parseTags(value: string): string[] {
  return [
    ...new Set(
      value
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

const optionalMinor = (value: number | null): number | undefined =>
  value === null || Number.isNaN(value) ? undefined : toMinorUnits(value);

export function toEventRequest(value: EventFormValue): EventWriteRequest {
  const tiers: EventWriteRequest['pricing']['tiers'] = {
    STANDARD: toMinorUnits(value.standardPrice ?? 0),
  };
  const premium = optionalMinor(value.premiumPrice);
  const vip = optionalMinor(value.vipPrice);
  const accessible = optionalMinor(value.accessiblePrice);
  if (premium !== undefined) tiers.PREMIUM = premium;
  if (vip !== undefined) tiers.VIP = vip;
  if (accessible !== undefined) tiers.ACCESSIBLE = accessible;

  return {
    title: value.title.trim(),
    description: value.description.trim(),
    category: value.category,
    venueId: value.venueId,
    startsAt: fromLocalInput(value.startsAt),
    endsAt: fromLocalInput(value.endsAt),
    pricing: { currency: value.currency, tiers, strategy: toStrategyConfig(value.strategy) },
    imageUrl: value.imageUrl.trim() || null,
    tags: parseTags(value.tags),
  };
}

export function toCreateRequest(value: EventFormValue): CreateEventRequest {
  return { ...toEventRequest(value), publish: value.publish };
}

export function toFormValue(event: EventSummary): EventFormValue {
  const { tiers } = event.pricing;
  const major = (minor: number | undefined) => (minor === undefined ? null : toMajorUnits(minor));
  return {
    title: event.title,
    description: event.description,
    category: event.category,
    venueId: event.venue.id,
    startsAt: toLocalInput(event.startsAt),
    endsAt: toLocalInput(event.endsAt),
    currency: event.pricing.currency,
    standardPrice: toMajorUnits(tiers.STANDARD),
    premiumPrice: major(tiers.PREMIUM),
    vipPrice: major(tiers.VIP),
    accessiblePrice: major(tiers.ACCESSIBLE),
    strategy: toStrategyFormValue(event.pricing.strategy),
    tags: event.tags.join(', '),
    imageUrl: event.imageUrl ?? '',
    publish: event.status === 'PUBLISHED',
  };
}

/** Group validator: sets `endsAfterStart` on the `endsAt` control. */
export const endsAfterStart: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const startsAt = group.get('startsAt')?.value as string | undefined;
  const endsAt = group.get('endsAt');
  if (!startsAt || !endsAt?.value) return null;
  const valid = new Date(endsAt.value as string) > new Date(startsAt);
  const others = { ...endsAt.errors };
  delete others['endsAfterStart'];
  if (valid) {
    endsAt.setErrors(Object.keys(others).length ? others : null);
    return null;
  }
  endsAt.setErrors({ ...others, endsAfterStart: true });
  return { endsAfterStart: true };
};

/** Empty or an https:// URL (the API only accepts https images). */
export const httpsUrl: ValidatorFn = (control) => {
  const value = (control.value as string | null)?.trim();
  if (!value) return null;
  try {
    return new URL(value).protocol === 'https:' ? null : { url: true };
  } catch {
    return { url: true };
  }
};
