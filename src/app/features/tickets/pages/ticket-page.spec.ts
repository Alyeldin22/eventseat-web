import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { failure } from '../../../../testing/auth-fixtures';
import { ticketWithQr } from '../../../../testing/ticket-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { apiErrorInterceptor } from '../../../core/http/interceptors/api-error.interceptor';
import { TicketPage } from './ticket-page';

const BASE = 'http://api.test/api/v1';

describe('TicketPage', () => {
  let fixture: ComponentFixture<TicketPage>;
  let backend: HttpTestingController;
  let el: HTMLElement;

  const q = (selector: string) => el.querySelector<HTMLElement>(selector);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TicketPage, getTranslocoTestingModule()],
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TicketPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('id', 't1');
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('shows the QR code, the seat and the typable code of a valid ticket', () => {
    backend.expectOne(`${BASE}/tickets/t1`).flush({ success: true, data: ticketWithQr() });
    fixture.detectChanges();

    const qr = q('[data-testid=qr]') as HTMLImageElement;
    expect(qr.src).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(qr.alt).toContain('Cairo Jazz Night');
    expect(qr.classList).not.toContain('opacity-20');
    expect(q('[data-testid=seat]')?.textContent).toContain('Row A');
    expect(q('[data-testid=short-code]')?.textContent?.trim()).toBe('ABCDE-12345');
    expect(q('[data-testid=short-code]')?.getAttribute('dir')).toBe('ltr');
    expect(q('[data-testid=qr-overlay]')).toBeNull();
  });

  it('greys out a ticket that was already used', () => {
    backend.expectOne(`${BASE}/tickets/t1`).flush({
      success: true,
      data: ticketWithQr({ status: 'CHECKED_IN', checkedInAt: '2026-12-20T18:42:00.000Z' }),
    });
    fixture.detectChanges();

    expect(q('[data-testid=qr]')?.classList).toContain('opacity-20');
    expect(q('[data-testid=qr-overlay]')?.textContent?.trim()).toBe('Checked in');
    expect(q('[data-testid=checked-in-at]')).not.toBeNull();
  });

  it('explains a missing ticket in the reader’s language', () => {
    backend
      .expectOne(`${BASE}/tickets/t1`)
      .flush(failure('TICKET_NOT_FOUND'), { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(q('[role=alert]')?.textContent?.trim()).toBe('We could not find this ticket.');
  });
});
