import { type Seat, type Section } from '../../venues/data-access/venue.models';
import { type SeatAvailability } from './booking.models';
import { applySeatChange, SeatGrid, seatStates, toggleSeat } from './seat-selection';

const seat = (id: string, number: number, x: number, y: number): Seat => ({
  id,
  number,
  category: 'STANDARD',
  x,
  y,
});

/**
 * Row A is numbered left to right, row B right to left (as some stadium
 * stands are), row C is shorter and offset.
 */
const sections: Section[] = [
  {
    code: 'S1',
    kind: 'ORCHESTRA',
    index: 1,
    name: 'Front',
    rows: [
      { label: 'A', seats: [seat('A-1', 1, 0, 0), seat('A-2', 2, 1, 0), seat('A-3', 3, 2, 0)] },
      { label: 'B', seats: [seat('B-1', 1, 2, 1), seat('B-2', 2, 1, 1), seat('B-3', 3, 0, 1)] },
    ],
  },
  {
    code: 'S2',
    kind: 'BALCONY',
    index: 1,
    name: 'Back',
    rows: [
      { label: 'C', seats: [seat('C-2', 2, 1.6, 3), seat('C-1', 1, 0.6, 3)] },
      { label: 'X', seats: [] },
    ],
  },
];

describe('seat selection', () => {
  describe('seatStates', () => {
    it('layers selection under live availability; sold wins over everything', () => {
      const states = seatStates(
        { eventId: 'e1', held: ['A-1', 'A-2'], sold: ['A-3'], mine: ['A-2'] },
        ['A-1', 'B-1', 'A-3'],
      );
      expect(Object.fromEntries(states)).toEqual({
        'A-1': 'held',
        'A-2': 'mine',
        'A-3': 'sold',
        'B-1': 'selected',
      });
      expect(seatStates(null, ['A-1']).get('A-1')).toBe('selected');
    });
  });

  describe('toggleSeat', () => {
    it('adds and removes seats, respecting the limit', () => {
      expect(toggleSeat([], 'A-1', 2)).toEqual({ selected: ['A-1'], limitReached: false });
      expect(toggleSeat(['A-1', 'A-2'], 'A-1', 2)).toEqual({
        selected: ['A-2'],
        limitReached: false,
      });
      expect(toggleSeat(['A-1', 'A-2'], 'A-3', 2)).toEqual({
        selected: ['A-1', 'A-2'],
        limitReached: true,
      });
    });
  });

  describe('SeatGrid', () => {
    const grid = new SeatGrid(sections);

    it('indexes every seat and skips empty rows', () => {
      expect(grid.size).toBe(8);
      expect(grid.has('C-1')).toBeTrue();
      expect(grid.has('Z-9')).toBeFalse();
    });

    it('enters at the start of the first row in reading order', () => {
      expect(grid.first('ltr')).toBe('A-1');
      expect(grid.first('rtl')).toBe('A-3');
      expect(new SeatGrid([]).first('ltr')).toBeNull();
    });

    it('moves by what is drawn, whatever the numbering', () => {
      expect(grid.move('A-1', 'ArrowRight', 'ltr')).toBe('A-2');
      // Row B is numbered right to left: the seat to the right of B-2 is B-1.
      expect(grid.move('B-2', 'ArrowRight', 'ltr')).toBe('B-1');
      expect(grid.move('B-2', 'ArrowLeft', 'ltr')).toBe('B-3');
      // Arrows mean the same in Arabic because the map is not mirrored.
      expect(grid.move('A-1', 'ArrowRight', 'rtl')).toBe('A-2');
    });

    it('stays put at the edges', () => {
      expect(grid.move('A-3', 'ArrowRight', 'ltr')).toBe('A-3');
      expect(grid.move('A-1', 'ArrowLeft', 'ltr')).toBe('A-1');
      expect(grid.move('A-2', 'ArrowUp', 'ltr')).toBe('A-2');
      expect(grid.move('C-1', 'ArrowDown', 'ltr')).toBe('C-1');
    });

    it('moves between rows and sections to the nearest seat', () => {
      expect(grid.move('A-3', 'ArrowDown', 'ltr')).toBe('B-1');
      expect(grid.move('B-3', 'ArrowDown', 'ltr')).toBe('C-1');
      expect(grid.move('C-2', 'ArrowUp', 'ltr')).toBe('B-1');
      expect(grid.move('C-1', 'ArrowUp', 'ltr')).toBe('B-2');
    });

    it('follows the reading direction for Home and End', () => {
      expect(grid.move('A-2', 'Home', 'ltr')).toBe('A-1');
      expect(grid.move('A-2', 'End', 'ltr')).toBe('A-3');
      expect(grid.move('A-2', 'Home', 'rtl')).toBe('A-3');
      expect(grid.move('B-2', 'Home', 'rtl')).toBe('B-1');
      expect(grid.move('B-2', 'End', 'rtl')).toBe('B-3');
    });

    it('recovers from an unknown seat by going to the first one', () => {
      expect(grid.move('nope', 'ArrowRight', 'rtl')).toBe('A-3');
    });
  });
});

describe('applySeatChange', () => {
  const snapshot: SeatAvailability = {
    eventId: 'e1',
    held: ['A-2', 'A-3'],
    sold: ['B-1'],
    mine: ['A-3'],
  };

  it('marks newly held seats as held and keeps the buyer’s own holds', () => {
    expect(applySeatChange(snapshot, { status: 'HELD', seatIds: ['A-1', 'A-3'] })).toEqual({
      eventId: 'e1',
      held: ['A-1', 'A-2', 'A-3'],
      sold: ['B-1'],
      mine: ['A-3'],
    });
  });

  it('moves sold seats out of every hold', () => {
    expect(applySeatChange(snapshot, { status: 'SOLD', seatIds: ['A-3'] })).toEqual({
      eventId: 'e1',
      held: ['A-2'],
      sold: ['A-3', 'B-1'],
      mine: [],
    });
  });

  it('frees released seats wherever they were', () => {
    expect(applySeatChange(snapshot, { status: 'FREE', seatIds: ['A-3', 'B-1', 'Z-9'] })).toEqual({
      eventId: 'e1',
      held: ['A-2'],
      sold: [],
      mine: [],
    });
  });

  it('never mutates the snapshot and ignores empty deltas', () => {
    const copy = structuredClone(snapshot);
    applySeatChange(snapshot, { status: 'SOLD', seatIds: ['A-2'] });
    expect(snapshot).toEqual(copy);
    expect(applySeatChange(snapshot, { status: 'FREE', seatIds: [] })).toBe(snapshot);
  });

  it('feeds straight into the seat states the map draws', () => {
    const next = applySeatChange(snapshot, { status: 'HELD', seatIds: ['C-1'] });
    expect(seatStates(next, ['C-1']).get('C-1')).toBe('held');
  });
});
