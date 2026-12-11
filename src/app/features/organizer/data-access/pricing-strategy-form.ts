import {
  type AbstractControl,
  type FormArray,
  type FormGroup,
  type ValidationErrors,
  type ValidatorFn,
} from '@angular/forms';
import {
  DEFAULT_STRATEGIES,
  type PricingStrategyConfig,
  type PricingStrategyType,
} from '../../pricing/data-access/pricing.models';

/**
 * The pricing-rule part of the event form. Organizers think in percent, the
 * API in basis points and shares, so the form keeps percent and the mapping
 * functions below convert both ways.
 */
export interface DemandStepFormValue {
  /** Share of seats taken, 0..100. */
  occupancyPercent: number | null;
  /** Price change, -90..200. */
  adjustmentPercent: number | null;
}

export interface StrategyFormValue {
  type: PricingStrategyType;
  daysBefore: number | null;
  hoursBefore: number | null;
  discountPercent: number | null;
  maxOccupancyPercent: number | null;
  steps: DemandStepFormValue[];
}

export const MAX_DEMAND_STEPS = 10;

/** Which fields each rule uses; the others are disabled (and so not validated). */
export const STRATEGY_FIELDS: Readonly<
  Record<PricingStrategyType, readonly (keyof StrategyFormValue)[]>
> = {
  FIXED: [],
  DEMAND: ['steps'],
  EARLY_BIRD: ['daysBefore', 'discountPercent'],
  LAST_MINUTE: ['hoursBefore', 'discountPercent', 'maxOccupancyPercent'],
};

const toBps = (percent: number | null): number => Math.round((percent ?? 0) * 100);
const toShare = (percent: number | null): number => Math.round(percent ?? 0) / 100;
const percentOfBps = (bps: number): number => bps / 100;
const percentOfShare = (share: number): number => Math.round(share * 100);

/** The form value for a stored rule; fields of other rules get their defaults. */
export function toStrategyFormValue(config: PricingStrategyConfig): StrategyFormValue {
  const earlyBird = config.type === 'EARLY_BIRD' ? config : DEFAULT_STRATEGIES.EARLY_BIRD;
  const lastMinute = config.type === 'LAST_MINUTE' ? config : DEFAULT_STRATEGIES.LAST_MINUTE;
  const demand = config.type === 'DEMAND' ? config : DEFAULT_STRATEGIES.DEMAND;
  const discountBps =
    config.type === 'EARLY_BIRD' || config.type === 'LAST_MINUTE'
      ? config.discountBps
      : earlyBird.discountBps;
  return {
    type: config.type,
    daysBefore: earlyBird.daysBefore,
    hoursBefore: lastMinute.hoursBefore,
    discountPercent: percentOfBps(discountBps),
    maxOccupancyPercent: percentOfShare(lastMinute.maxOccupancy),
    steps: demand.steps.map((step) => ({
      occupancyPercent: percentOfShare(step.occupancy),
      adjustmentPercent: percentOfBps(step.adjustmentBps),
    })),
  };
}

/** The API config for the chosen rule; fields of other rules are ignored. */
export function toStrategyConfig(value: StrategyFormValue): PricingStrategyConfig {
  switch (value.type) {
    case 'FIXED':
      return { type: 'FIXED' };
    case 'DEMAND':
      return {
        type: 'DEMAND',
        steps: value.steps.map((step) => ({
          occupancy: toShare(step.occupancyPercent),
          adjustmentBps: toBps(step.adjustmentPercent),
        })),
      };
    case 'EARLY_BIRD':
      return {
        type: 'EARLY_BIRD',
        daysBefore: Math.round(value.daysBefore ?? 0),
        discountBps: toBps(value.discountPercent),
      };
    case 'LAST_MINUTE':
      return {
        type: 'LAST_MINUTE',
        hoursBefore: Math.round(value.hoursBefore ?? 0),
        discountBps: toBps(value.discountPercent),
        maxOccupancy: toShare(value.maxOccupancyPercent),
      };
  }
}

/** Enables the controls the chosen rule uses and disables the rest. */
export function applyStrategyType(group: FormGroup, type: PricingStrategyType): void {
  const used = new Set<string>(STRATEGY_FIELDS[type]);
  for (const [name, control] of Object.entries(group.controls)) {
    if (name === 'type') continue;
    if (used.has(name)) control.enable({ emitEvent: false });
    else control.disable({ emitEvent: false });
  }
}

/** Array validator: demand steps must start at strictly increasing occupancy. */
export const ascendingSteps: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const steps = (control as FormArray).getRawValue() as DemandStepFormValue[];
  for (let i = 1; i < steps.length; i += 1) {
    const previous = steps[i - 1]!.occupancyPercent;
    const current = steps[i]!.occupancyPercent;
    if (previous !== null && current !== null && current <= previous) {
      return { stepsOrder: true };
    }
  }
  return null;
};
