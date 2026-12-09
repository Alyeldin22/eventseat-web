import { FormControl } from '@angular/forms';
import { DEFAULT_LAYOUT, integer, parseStandList, toLayoutConfig } from './venue-form';

describe('venue form mapping', () => {
  it('builds a theatre config and caps premium rows at the orchestra size', () => {
    expect(toLayoutConfig({ ...DEFAULT_LAYOUT, orchestraRows: 2, premiumRows: 5 })).toEqual({
      type: 'THEATER',
      orchestraRows: 2,
      balconyRows: 4,
      seatsPerRow: 16,
      rowWidening: 1,
      premiumRows: 2,
    });
  });

  it('builds stadium and flat configs with only their own fields', () => {
    expect(toLayoutConfig({ ...DEFAULT_LAYOUT, type: 'STADIUM', vipStands: '3, 1,3' })).toEqual({
      type: 'STADIUM',
      stands: 4,
      rowsPerStand: 20,
      seatsPerRow: 16,
      vipStands: [1, 3],
    });
    expect(toLayoutConfig({ ...DEFAULT_LAYOUT, type: 'FLAT' })).toEqual({
      type: 'FLAT',
      rows: 10,
      seatsPerRow: 16,
      aisleEvery: 0,
    });
  });

  it('rejects VIP stands that do not exist', () => {
    expect(parseStandList('1, 5', 4)).toBeNull();
    expect(parseStandList('x', 4)).toBeNull();
    expect(parseStandList('', 4)).toEqual([]);
    expect(toLayoutConfig({ ...DEFAULT_LAYOUT, type: 'STADIUM', vipStands: '9' })).toBeNull();
  });

  it('flags fractional numbers', () => {
    expect(integer(new FormControl(2.5))).toEqual({ integer: true });
    expect(integer(new FormControl(2))).toBeNull();
    expect(integer(new FormControl(null))).toBeNull();
  });
});
