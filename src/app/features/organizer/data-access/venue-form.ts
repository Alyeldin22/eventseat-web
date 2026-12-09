import { type ValidatorFn } from '@angular/forms';
import { type LayoutConfig, type LayoutType } from '../../venues/data-access/venue.models';

/** Every numeric layout field the venue form can show; which ones apply depends on the type. */
export interface LayoutFormValue {
  type: LayoutType;
  orchestraRows: number;
  balconyRows: number;
  seatsPerRow: number;
  rowWidening: number;
  premiumRows: number;
  stands: number;
  rowsPerStand: number;
  vipStands: string;
  rows: number;
  aisleEvery: number;
}

export interface NumberField {
  name: keyof LayoutFormValue;
  labelKey: string;
  min: number;
  max: number;
}

const field = (
  name: keyof LayoutFormValue,
  label: string,
  min: number,
  max: number,
): NumberField => ({
  name,
  labelKey: `organizer.venueForm.fields.${label}`,
  min,
  max,
});

/** Same limits as the API's Zod schema, so the form catches problems before submitting. */
export const LAYOUT_FIELDS: Record<LayoutType, NumberField[]> = {
  THEATER: [
    field('orchestraRows', 'orchestraRows', 1, 60),
    field('balconyRows', 'balconyRows', 0, 30),
    field('seatsPerRow', 'frontRowSeats', 2, 80),
    field('rowWidening', 'rowWidening', 0, 4),
    field('premiumRows', 'premiumRows', 0, 10),
  ],
  STADIUM: [
    field('stands', 'stands', 2, 16),
    field('rowsPerStand', 'rowsPerStand', 1, 60),
    field('seatsPerRow', 'seatsPerRow', 1, 80),
  ],
  FLAT: [
    field('rows', 'rows', 1, 100),
    field('seatsPerRow', 'seatsPerRow', 1, 100),
    field('aisleEvery', 'aisleEvery', 0, 50),
  ],
};

/** Starting values; `seatsPerRow` is shared by every layout type. */
export const DEFAULT_LAYOUT: LayoutFormValue = {
  type: 'THEATER',
  orchestraRows: 12,
  balconyRows: 4,
  seatsPerRow: 16,
  rowWidening: 1,
  premiumRows: 3,
  stands: 4,
  rowsPerStand: 20,
  vipStands: '1',
  rows: 10,
  aisleEvery: 0,
};

/** "1, 3,3" → [1, 3]; null when something is not a stand number. */
export function parseStandList(value: string, stands: number): number[] | null {
  const parts = value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const numbers = parts.map(Number);
  if (numbers.some((n) => !Number.isInteger(n) || n < 1 || n > stands)) return null;
  return [...new Set(numbers)].sort((a, b) => a - b);
}

export function toLayoutConfig(value: LayoutFormValue): LayoutConfig | null {
  switch (value.type) {
    case 'THEATER':
      return {
        type: 'THEATER',
        orchestraRows: value.orchestraRows,
        balconyRows: value.balconyRows,
        seatsPerRow: value.seatsPerRow,
        rowWidening: value.rowWidening,
        premiumRows: Math.min(value.premiumRows, value.orchestraRows),
      };
    case 'STADIUM': {
      const vipStands = parseStandList(value.vipStands, value.stands);
      return vipStands === null
        ? null
        : {
            type: 'STADIUM',
            stands: value.stands,
            rowsPerStand: value.rowsPerStand,
            seatsPerRow: value.seatsPerRow,
            vipStands,
          };
    }
    case 'FLAT':
      return {
        type: 'FLAT',
        rows: value.rows,
        seatsPerRow: value.seatsPerRow,
        aisleEvery: value.aisleEvery,
      };
  }
}

/** Integer check for number inputs (min/max are handled by Angular's validators). */
export const integer: ValidatorFn = (control) => {
  const value = control.value as number | null;
  return value === null || Number.isInteger(value) ? null : { integer: true };
};
