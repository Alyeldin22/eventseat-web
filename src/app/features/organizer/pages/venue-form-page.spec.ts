import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { venue } from '../../../../testing/event-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { VenueFormPage } from './venue-form-page';

const BASE = 'http://api.test/api/v1';

describe('VenueFormPage', () => {
  let fixture: ComponentFixture<VenueFormPage>;
  let backend: HttpTestingController;
  let router: Router;
  let el: HTMLElement;

  function set(selector: string, value: string): void {
    const input = el.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`missing ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VenueFormPage, getTranslocoTestingModule()],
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

  function create(): void {
    fixture = TestBed.createComponent(VenueFormPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('previews the capacity of the default theatre layout after a pause', fakeAsync(() => {
    create();
    tick(400);

    const req = backend.expectOne(`${BASE}/venues/preview`);
    expect(req.request.body).toEqual({
      type: 'THEATER',
      orchestraRows: 12,
      balconyRows: 4,
      seatsPerRow: 16,
      rowWidening: 1,
      premiumRows: 3,
    });
    req.flush({ success: true, data: { capacity: 4, sections: venue().sections } });
    fixture.detectChanges();

    expect(el.querySelector('[data-testid=capacity]')?.textContent).toContain('Capacity: 4 seats');
    expect(el.querySelectorAll('svg circle').length).toBe(4);
  }));

  it('switches fields per layout type and skips the preview while a value is out of range', fakeAsync(() => {
    create();
    tick(400);
    backend
      .expectOne(`${BASE}/venues/preview`)
      .flush({ success: true, data: { capacity: 4, sections: [] } });

    el.querySelector<HTMLInputElement>('[data-testid=layout-STADIUM]')?.click();
    fixture.detectChanges();
    expect(el.querySelector('#stands')).not.toBeNull();
    expect(el.querySelector('#orchestraRows')).toBeNull();

    set('#stands', '40');
    fixture.detectChanges();
    tick(400);
    backend.expectNone(`${BASE}/venues/preview`);
    expect(el.textContent).toContain('Must be at most 16.');
  }));

  it('creates the venue and continues to the event form with it selected', fakeAsync(() => {
    create();
    set('#name', 'Cairo Opera House');
    set('#city', 'Cairo');
    set('#address', 'Zamalek');
    tick(400);
    backend
      .expectOne(`${BASE}/venues/preview`)
      .flush({ success: true, data: { capacity: 4, sections: [] } });

    el.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    const req = backend.expectOne(`${BASE}/venues`);
    expect(req.request.body).toEqual(
      jasmine.objectContaining({
        name: 'Cairo Opera House',
        layout: jasmine.objectContaining({ type: 'THEATER' }),
      }),
    );
    req.flush({ success: true, data: venue({ id: 'v9' }) });

    expect(router.navigate).toHaveBeenCalledWith(['/organizer/events/new'], {
      queryParams: { venueId: 'v9' },
    });
  }));
});
