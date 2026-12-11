import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { DEFAULT_STRATEGIES } from '../../pricing/data-access/pricing.models';
import {
  applyStrategyType,
  ascendingSteps,
  type StrategyFormValue,
  toStrategyConfig,
  toStrategyFormValue,
} from './pricing-strategy-form';

describe('pricing strategy form', () => {
  it('round-trips every default rule through the form', () => {
    for (const config of Object.values(DEFAULT_STRATEGIES)) {
      expect(toStrategyConfig(toStrategyFormValue(config))).toEqual(config);
    }
  });

  it('shows percentages and prefills the fields of other rules with defaults', () => {
    expect(toStrategyFormValue({ type: 'EARLY_BIRD', daysBefore: 14, discountBps: 1_250 })).toEqual(
      {
        type: 'EARLY_BIRD',
        daysBefore: 14,
        hoursBefore: 48,
        discountPercent: 12.5,
        maxOccupancyPercent: 80,
        steps: [
          { occupancyPercent: 50, adjustmentPercent: 10 },
          { occupancyPercent: 75, adjustmentPercent: 20 },
          { occupancyPercent: 90, adjustmentPercent: 35 },
        ],
      },
    );
  });

  it('converts percent to basis points and shares, rounding what the API needs whole', () => {
    const value: StrategyFormValue = {
      ...toStrategyFormValue({ type: 'FIXED' }),
      type: 'LAST_MINUTE',
      hoursBefore: 24.4,
      discountPercent: 33.333,
      maxOccupancyPercent: 66.6,
    };
    expect(toStrategyConfig(value)).toEqual({
      type: 'LAST_MINUTE',
      hoursBefore: 24,
      discountBps: 3_333,
      maxOccupancy: 0.67,
    });
    expect(
      toStrategyConfig({
        ...value,
        type: 'DEMAND',
        steps: [{ occupancyPercent: 40, adjustmentPercent: -5 }],
      }),
    ).toEqual({ type: 'DEMAND', steps: [{ occupancy: 0.4, adjustmentBps: -500 }] });
  });

  it('enables only the fields the chosen rule uses', () => {
    const group = new FormGroup({
      type: new FormControl('FIXED'),
      daysBefore: new FormControl(30),
      hoursBefore: new FormControl(48),
      discountPercent: new FormControl(20),
      maxOccupancyPercent: new FormControl(80),
      steps: new FormArray<FormGroup>([]),
    });
    applyStrategyType(group, 'LAST_MINUTE');
    const enabled = Object.entries(group.controls)
      .filter(([, c]) => c.enabled)
      .map(([name]) => name);
    expect(enabled).toEqual(['type', 'hoursBefore', 'discountPercent', 'maxOccupancyPercent']);
    applyStrategyType(group, 'FIXED');
    expect(group.controls.discountPercent.disabled).toBeTrue();
  });

  it('requires demand steps in ascending order', () => {
    const steps = (...occupancies: (number | null)[]) =>
      new FormArray(
        occupancies.map(
          (occupancyPercent) =>
            new FormGroup({
              occupancyPercent: new FormControl(occupancyPercent),
              adjustmentPercent: new FormControl(10),
            }),
        ),
        ascendingSteps,
      );
    expect(steps(10, 50, 90).errors).toBeNull();
    expect(steps(50, 50).errors).toEqual({ stepsOrder: true });
    expect(steps(80, 20).errors).toEqual({ stepsOrder: true });
    expect(steps(null, 20).errors).toBeNull();
  });
});
