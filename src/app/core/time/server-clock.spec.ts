import { TestBed } from '@angular/core/testing';
import { NOW, ServerClock } from './server-clock';

describe('ServerClock', () => {
  let local = 0;
  let clock: ServerClock;

  beforeEach(() => {
    local = Date.parse('2026-12-10T12:00:00.000Z');
    TestBed.configureTestingModule({ providers: [{ provide: NOW, useValue: () => local }] });
    clock = TestBed.inject(ServerClock);
  });

  it('follows the local clock until synced', () => {
    expect(clock.now()).toBe(local);
    expect(clock.offsetMs()).toBe(0);
  });

  it('corrects for a device clock that is behind or ahead', () => {
    clock.sync('2026-12-10T12:02:00.000Z');
    expect(clock.offsetMs()).toBe(120_000);
    local += 1_000;
    expect(clock.now()).toBe(Date.parse('2026-12-10T12:02:01.000Z'));

    clock.sync('2026-12-10T11:58:01.000Z');
    expect(clock.offsetMs()).toBe(-120_000);
  });

  it('ignores missing or invalid server times', () => {
    clock.sync('2026-12-10T12:01:00.000Z');
    clock.sync(null);
    clock.sync('not a date');
    expect(clock.offsetMs()).toBe(60_000);
  });
});
