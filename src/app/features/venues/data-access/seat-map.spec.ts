import { seatBounds, seatsByCategory, viewBoxFor } from './seat-map';
import { type Section } from './venue.models';

const sections: Section[] = [
  {
    code: 'ORC',
    kind: 'ORCHESTRA',
    index: 1,
    name: 'Orchestra',
    rows: [
      {
        label: 'A',
        seats: [
          { id: 'ORC-A-1', number: 1, category: 'PREMIUM', x: -1, y: 0 },
          { id: 'ORC-A-2', number: 2, category: 'PREMIUM', x: 1, y: 0 },
        ],
      },
      {
        label: 'B',
        seats: [
          { id: 'ORC-B-1', number: 1, category: 'ACCESSIBLE', x: -2, y: 1 },
          { id: 'ORC-B-2', number: 2, category: 'STANDARD', x: 2, y: 1.5 },
        ],
      },
    ],
  },
];

describe('seat map helpers', () => {
  it('counts seats per category in canonical order', () => {
    expect(seatsByCategory(sections)).toEqual([
      { category: 'STANDARD', count: 1 },
      { category: 'PREMIUM', count: 2 },
      { category: 'ACCESSIBLE', count: 1 },
    ]);
    expect(seatsByCategory([])).toEqual([]);
  });

  it('computes bounds and a padded viewBox', () => {
    const bounds = seatBounds(sections);
    expect(bounds).toEqual({ minX: -2, minY: 0, maxX: 2, maxY: 1.5 });
    expect(viewBoxFor(bounds, 1)).toBe('-3 -1 6 3.5');
    expect(viewBoxFor(bounds, 1, 2)).toBe('-3 -3 6 5.5');
  });

  it('gives an empty map a unit box', () => {
    expect(seatBounds([])).toEqual({ minX: 0, minY: 0, maxX: 1, maxY: 1 });
  });
});
