import {
  type ComponentFixture,
  discardPeriodicTasks,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { NOW } from '../../../core/time/server-clock';
import { HoldTimer } from './hold-timer';

describe('HoldTimer', () => {
  let fixture: ComponentFixture<HoldTimer>;
  let now: number;
  let expired: number;

  const shown = () =>
    (fixture.nativeElement as HTMLElement).querySelector('[data-testid=countdown]')?.textContent;

  beforeEach(() => {
    now = Date.parse('2026-12-10T12:00:00.000Z');
    TestBed.configureTestingModule({
      imports: [HoldTimer, getTranslocoTestingModule()],
      providers: [{ provide: NOW, useValue: () => now }],
    });
  });

  function create(): void {
    // Inside fakeAsync, so the component's interval runs on the fake clock.
    fixture = TestBed.createComponent(HoldTimer);
    fixture.componentRef.setInput('expiresAt', '2026-12-10T12:01:05.000Z');
    expired = 0;
    fixture.componentInstance.expired.subscribe(() => (expired += 1));
    fixture.detectChanges();
  }

  it('counts down every second and signals expiry once', fakeAsync(() => {
    create();
    expect(shown()).toBe('01:05');

    now += 6_000;
    tick(1_000);
    fixture.detectChanges();
    expect(shown()).toBe('00:59');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Less than a minute');

    now += 60_000;
    tick(1_000);
    fixture.detectChanges();
    expect(shown()).toBe('00:00');
    expect(expired).toBe(1);

    now += 5_000;
    tick(1_000);
    fixture.detectChanges();
    expect(expired).toBe(1);
    discardPeriodicTasks();
  }));
});
