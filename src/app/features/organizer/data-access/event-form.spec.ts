import { FormControl, FormGroup } from '@angular/forms';
import { eventSummary } from '../../../../testing/event-fixtures';
import {
  endsAfterStart,
  type EventFormValue,
  fromLocalInput,
  httpsUrl,
  parseTags,
  toCreateRequest,
  toFormValue,
  toLocalInput,
} from './event-form';
import { toStrategyFormValue } from './pricing-strategy-form';

const formValue: EventFormValue = {
  title: '  Jazz Night ',
  description: ' Live ',
  category: 'CONCERT',
  venueId: 'v1',
  startsAt: '2026-12-20T20:00',
  endsAt: '2026-12-20T23:00',
  currency: 'EGP',
  standardPrice: 499.99,
  premiumPrice: null,
  vipPrice: 1500,
  accessiblePrice: 0,
  strategy: { ...toStrategyFormValue({ type: 'FIXED' }), type: 'EARLY_BIRD', daysBefore: 10 },
  tags: 'Jazz, live, ,jazz',
  imageUrl: ' ',
  publish: true,
};

describe('event form mapping', () => {
  it('round-trips datetime-local values through ISO', () => {
    expect(toLocalInput(fromLocalInput('2026-12-20T20:05'))).toBe('2026-12-20T20:05');
  });

  it('normalises tags', () => {
    expect(parseTags('Jazz, live, ,jazz')).toEqual(['jazz', 'live']);
    expect(parseTags('')).toEqual([]);
  });

  it('builds the API request with minor-unit prices and drops empty tiers', () => {
    const request = toCreateRequest(formValue);

    expect(request).toEqual({
      title: 'Jazz Night',
      description: 'Live',
      category: 'CONCERT',
      venueId: 'v1',
      startsAt: fromLocalInput('2026-12-20T20:00'),
      endsAt: fromLocalInput('2026-12-20T23:00'),
      pricing: {
        currency: 'EGP',
        tiers: { STANDARD: 49_999, VIP: 150_000, ACCESSIBLE: 0 },
        strategy: { type: 'EARLY_BIRD', daysBefore: 10, discountBps: 2_000 },
      },
      imageUrl: null,
      tags: ['jazz', 'live'],
      publish: true,
    });
  });

  it('fills the form from an existing event', () => {
    const value = toFormValue(eventSummary({ imageUrl: 'https://img.test/a.png' }));

    expect(value).toEqual(
      jasmine.objectContaining({
        venueId: 'v1',
        standardPrice: 500,
        premiumPrice: null,
        vipPrice: 1500,
        tags: 'jazz',
        imageUrl: 'https://img.test/a.png',
        publish: true,
      }),
    );
    expect(fromLocalInput(value.startsAt)).toBe('2026-12-20T18:00:00.000Z');
  });
});

describe('event form validators', () => {
  it('requires the end to be after the start', () => {
    const group = new FormGroup(
      {
        startsAt: new FormControl('2026-12-20T20:00'),
        endsAt: new FormControl('2026-12-20T19:00'),
      },
      { validators: endsAfterStart },
    );
    expect(group.controls.endsAt.hasError('endsAfterStart')).toBeTrue();

    group.controls.endsAt.setValue('2026-12-20T21:00');
    expect(group.controls.endsAt.errors).toBeNull();
    expect(group.valid).toBeTrue();
  });

  it('accepts empty or https URLs only', () => {
    expect(httpsUrl(new FormControl(''))).toBeNull();
    expect(httpsUrl(new FormControl('https://img.test/a.png'))).toBeNull();
    expect(httpsUrl(new FormControl('http://img.test/a.png'))).toEqual({ url: true });
    expect(httpsUrl(new FormControl('not a url'))).toEqual({ url: true });
  });
});
