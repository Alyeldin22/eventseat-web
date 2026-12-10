import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { venue } from '../../../../testing/event-fixtures';
import { getTranslocoTestingModule } from '../../../../testing/transloco-testing';
import { LanguageService } from '../../../core/i18n/language.service';
import { type SeatState } from '../data-access/seat-selection';
import { SeatPicker } from './seat-picker';

describe('SeatPicker', () => {
  let fixture: ComponentFixture<SeatPicker>;
  let el: HTMLElement;
  let toggled: string[];

  const seatEl = (id: string) => el.querySelector<SVGElement>(`[data-seat-id="${id}"]`)!;
  const key = (id: string, k: string) =>
    seatEl(id).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

  function render(states: [string, SeatState][] = []): void {
    fixture = TestBed.createComponent(SeatPicker);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('sections', venue().sections);
    fixture.componentRef.setInput('layoutType', 'THEATER');
    fixture.componentRef.setInput('venueName', 'Cairo Opera House');
    fixture.componentRef.setInput('states', new Map(states));
    toggled = [];
    fixture.componentInstance.seatToggle.subscribe((id) => toggled.push(id));
    fixture.detectChanges();
    document.body.appendChild(el);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SeatPicker, getTranslocoTestingModule()] });
  });

  afterEach(() => {
    el?.remove();
    // The language is global (html dir/lang, storage); leave it as other specs expect.
    TestBed.inject(LanguageService).use('en');
  });

  it('renders each seat as a labelled checkbox reflecting its state', () => {
    render([
      ['ORC-A-1', 'sold'],
      ['ORC-B-2', 'selected'],
    ]);

    expect(el.querySelectorAll('[role=checkbox]').length).toBe(4);
    expect(seatEl('ORC-A-1').getAttribute('aria-disabled')).toBe('true');
    expect(seatEl('ORC-A-1').getAttribute('aria-label')).toBe(
      'Orchestra, row A, seat 1, VIP: sold',
    );
    expect(seatEl('ORC-B-2').getAttribute('aria-checked')).toBe('true');
    expect(seatEl('ORC-A-2').getAttribute('aria-label')).toContain('available');
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Seat map of Cairo Opera House',
    );
  });

  it('toggles available and selected seats only', () => {
    render([
      ['ORC-A-1', 'held'],
      ['ORC-B-2', 'selected'],
    ]);

    seatEl('ORC-A-1').dispatchEvent(new MouseEvent('click'));
    seatEl('ORC-A-2').dispatchEvent(new MouseEvent('click'));
    seatEl('ORC-B-2').dispatchEvent(new MouseEvent('click'));

    expect(toggled).toEqual(['ORC-A-2', 'ORC-B-2']);
  });

  it('is one tab stop and moves focus with the arrow keys', () => {
    render();
    const tabbable = () =>
      Array.from(el.querySelectorAll('[tabindex="0"]')).map((e) => e.getAttribute('data-seat-id'));
    expect(tabbable()).toEqual(['ORC-A-1']);

    key('ORC-A-1', 'ArrowRight');
    fixture.detectChanges();
    expect(document.activeElement).toBe(seatEl('ORC-A-2'));
    expect(tabbable()).toEqual(['ORC-A-2']);

    key('ORC-A-2', 'ArrowDown');
    fixture.detectChanges();
    expect(document.activeElement).toBe(seatEl('ORC-B-2'));

    key('ORC-B-2', ' ');
    key('ORC-B-2', 'Enter');
    expect(toggled).toEqual(['ORC-B-2', 'ORC-B-2']);
  });

  it('starts at the right-hand end of the first row in Arabic', () => {
    TestBed.inject(LanguageService).use('ar');
    render();
    expect(el.querySelector('[tabindex="0"]')?.getAttribute('data-seat-id')).toBe('ORC-A-2');
    key('ORC-A-2', 'Home');
    expect(document.activeElement).toBe(seatEl('ORC-A-2'));
    key('ORC-A-2', 'End');
    expect(document.activeElement).toBe(seatEl('ORC-A-1'));
  });
});
