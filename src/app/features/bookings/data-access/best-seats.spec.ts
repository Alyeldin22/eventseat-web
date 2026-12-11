import { suggestion } from '../../../../testing/pricing-fixtures';
import { blockPlace, clampQuantity, scoreReasons } from './best-seats';

describe('best seats helpers', () => {
  it('describes where a block sits, whatever the seat order', () => {
    expect(blockPlace(suggestion(['ORC-B-7', 'ORC-B-5', 'ORC-B-6']))).toEqual({
      sectionKind: 'ORCHESTRA',
      sectionIndex: 1,
      row: 'B',
      from: 5,
      to: 7,
    });
    expect(blockPlace(suggestion([]))).toBeNull();
  });

  it('lists the strong points and the stranded-seat warning', () => {
    expect(scoreReasons({ centrality: 1, front: 0.75, price: 0.2, orphans: 0 })).toEqual([
      'central',
      'front',
    ]);
    expect(scoreReasons({ centrality: 0.1, front: 0, price: 1, orphans: 1 })).toEqual([
      'price',
      'orphans',
    ]);
    expect(scoreReasons({ centrality: 0, front: 0, price: 0, orphans: 0 })).toEqual([]);
  });

  it('keeps the group size between 1 and the hold limit', () => {
    expect(clampQuantity(0, 10)).toBe(1);
    expect(clampQuantity(4.4, 10)).toBe(4);
    expect(clampQuantity(25, 10)).toBe(10);
    expect(clampQuantity(Number.NaN, 10)).toBe(1);
  });
});
