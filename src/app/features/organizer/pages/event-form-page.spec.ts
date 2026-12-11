import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { eventDetails, eventSummary } from '../../../../testing/event-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { EventFormPage } from './event-form-page';

const BASE = 'http://api.test/api/v1';
const venues = [
  {
    id: 'v1',
    name: 'Cairo Opera House',
    city: 'Cairo',
    address: 'Zamalek',
    layoutType: 'THEATER',
    capacity: 4,
    ownerId: 'u1',
  },
  {
    id: 'v2',
    name: 'Hall B',
    city: 'Giza',
    address: 'Dokki',
    layoutType: 'FLAT',
    capacity: 8,
    ownerId: 'u1',
  },
];

describe('EventFormPage', () => {
  let fixture: ComponentFixture<EventFormPage>;
  let backend: HttpTestingController;
  let router: Router;
  let el: HTMLElement;

  function create(inputs: Record<string, string> = {}): void {
    fixture = TestBed.createComponent(EventFormPage);
    el = fixture.nativeElement as HTMLElement;
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    backend.expectOne((r) => r.url === `${BASE}/venues`).flush({ success: true, data: venues });
    fixture.detectChanges();
  }

  function set(selector: string, value: string): void {
    const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
    if (!input) throw new Error(`missing ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    input.dispatchEvent(new Event('blur'));
  }

  function submit(): void {
    el.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    fixture.detectChanges();
  }

  function fillValidForm(): void {
    set('#title', 'Cairo Jazz Night');
    set('#venueId', 'v1');
    set('#startsAt', '2027-01-10T20:00');
    set('#endsAt', '2027-01-10T23:00');
    set('#standardPrice', '250');
    set('#vipPrice', '900.5');
    set('#tags', 'Jazz, live');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EventFormPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => backend.verify());

  it('lists venues and validates before calling the API', () => {
    create();

    expect(el.querySelectorAll('#venueId option').length).toBe(3);
    submit();
    expect(el.textContent).toContain('This field is required.');
    backend.expectNone(`${BASE}/events`);
  });

  it('rejects an end time before the start', () => {
    create();
    fillValidForm();
    set('#endsAt', '2027-01-10T19:00');
    submit();

    expect(el.textContent).toContain('Must be after the start time.');
    backend.expectNone(`${BASE}/events`);
  });

  it('creates an event with minor-unit prices and opens it', () => {
    create({ venueId: 'v2' });
    expect(el.querySelector<HTMLSelectElement>('#venueId')?.value).toBe('v2');
    fillValidForm();
    submit();

    const req = backend.expectOne(`${BASE}/events`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(
      jasmine.objectContaining({
        title: 'Cairo Jazz Night',
        venueId: 'v1',
        pricing: {
          currency: 'EGP',
          tiers: { STANDARD: 25_000, VIP: 90_050 },
          strategy: { type: 'FIXED' },
        },
        tags: ['jazz', 'live'],
        publish: false,
      }),
    );
    req.flush({ success: true, data: eventSummary({ id: 'new1' }) });

    expect(router.navigate).toHaveBeenCalledWith(['/events', 'new1']);
  });

  it('sends the chosen pricing rule with its own fields only', () => {
    create();
    fillValidForm();
    expect(el.querySelector('#discountPercent')).toBeNull();

    set('#strategyType', 'LAST_MINUTE');
    fixture.detectChanges();
    expect(el.textContent).toContain('A discount close to the start');
    set('#hoursBefore', '24');
    set('#discountPercent', '15');
    set('#maxOccupancyPercent', '70');
    submit();

    const req = backend.expectOne(`${BASE}/events`);
    expect(req.request.body.pricing.strategy).toEqual({
      type: 'LAST_MINUTE',
      hoursBefore: 24,
      discountBps: 1_500,
      maxOccupancy: 0.7,
    });
    req.flush({ success: true, data: eventSummary({ id: 'new2' }) });
  });

  it('edits demand steps and blocks steps out of order', () => {
    create();
    fillValidForm();
    set('#strategyType', 'DEMAND');
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid=demand-step]').length).toBe(3);

    el.querySelector<HTMLButtonElement>('[data-testid=add-step]')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid=demand-step]').length).toBe(4);
    expect(el.querySelector<HTMLInputElement>('#stepOccupancy3')?.value).toBe('100');

    set('#stepOccupancy1', '40');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid=steps-order]')).not.toBeNull();
    submit();
    backend.expectNone(`${BASE}/events`);

    set('#stepOccupancy1', '60');
    set('#stepIncrease3', '50');
    fixture.detectChanges();
    submit();
    const req = backend.expectOne(`${BASE}/events`);
    expect(req.request.body.pricing.strategy).toEqual({
      type: 'DEMAND',
      steps: [
        { occupancy: 0.5, adjustmentBps: 1_000 },
        { occupancy: 0.6, adjustmentBps: 2_000 },
        { occupancy: 0.9, adjustmentBps: 3_500 },
        { occupancy: 1, adjustmentBps: 5_000 },
      ],
    });
    req.flush({ success: true, data: eventSummary({ id: 'new3' }) });
  });

  it('shows which event clashes with the chosen time', () => {
    create();
    fillValidForm();
    submit();

    backend.expectOne(`${BASE}/events`).flush(
      {
        success: false,
        error: { code: 'EVENT_SCHEDULE_CONFLICT', message: 'x', details: { title: 'Derby Night' } },
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    const error = el.querySelector('[data-testid=form-error]')?.textContent ?? '';
    expect(error).toContain('already booked');
    expect(error).toContain('Derby Night');
  });

  it('edits a published event without sending the locked venue', () => {
    create({ id: 'e1' });
    backend.expectOne(`${BASE}/events/e1`).flush({ success: true, data: eventDetails() });
    fixture.detectChanges();

    expect(el.querySelector<HTMLInputElement>('#title')?.value).toBe('Cairo Jazz Night');
    expect(el.querySelector<HTMLSelectElement>('#venueId')?.disabled).toBeTrue();
    expect(el.textContent).toContain('The venue can only change while the event is a draft.');
    expect(el.querySelector<HTMLSelectElement>('#strategyType')?.value).toBe('FIXED');

    set('#title', 'Cairo Jazz Night II');
    submit();
    const req = backend.expectOne(`${BASE}/events/e1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.title).toBe('Cairo Jazz Night II');
    expect('venueId' in req.request.body).toBeFalse();
    req.flush({ success: true, data: eventSummary() });
  });
});
