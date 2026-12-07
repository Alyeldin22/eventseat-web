import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { StatusCard } from './status-card';

describe('StatusCard', () => {
  let fixture: ComponentFixture<StatusCard>;
  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [StatusCard, getTranslocoTestingModule()] });
    fixture = TestBed.createComponent(StatusCard);
  });

  it('shows operational status and latency when up', () => {
    fixture.componentRef.setInput('status', 'up');
    fixture.componentRef.setInput('latencyMs', 7);
    fixture.detectChanges();

    expect(element().querySelector('[data-testid="api-status"]')?.textContent).toContain(
      'Operational',
    );
    expect(element().textContent).toContain('7 ms');
  });

  it('shows the translated error when down', () => {
    fixture.componentRef.setInput('status', 'down');
    fixture.componentRef.setInput('errorKey', 'errors.SERVICE_UNAVAILABLE');
    fixture.detectChanges();

    expect(element().querySelector('[role="alert"]')?.textContent).toContain(
      'temporarily unavailable',
    );
  });

  it('disables retry while loading and emits retry otherwise', () => {
    let retries = 0;
    fixture.componentInstance.retry.subscribe(() => retries++);

    fixture.componentRef.setInput('status', 'loading');
    fixture.detectChanges();
    const button = element().querySelector('button') as HTMLButtonElement;
    expect(button.disabled).toBeTrue();

    fixture.componentRef.setInput('status', 'down');
    fixture.detectChanges();
    button.click();
    expect(retries).toBe(1);
  });
});
