export type RadioInfiniteSeedVarianceType =
  | 'LOWER'
  | 'HIGHER'
  | 'BOTH';

export interface RadioInfiniteSeedLifespanPolicy {
  readonly primarySeedBase: number;
  readonly primarySeedVarianceEnabled: boolean;
  readonly primarySeedVarianceAmount: number;
  readonly primarySeedVarianceType: RadioInfiniteSeedVarianceType;
}

export interface RadioInfiniteSeedLifespanRange {
  readonly minimum: number;
  readonly maximum: number;
}

export const MAX_RADIO_INFINITE_SEED_LIFESPAN = 10;

export const DEFAULT_RADIO_INFINITE_SEED_LIFESPAN:
  Readonly<RadioInfiniteSeedLifespanPolicy> = Object.freeze({
    primarySeedBase: 4,
    primarySeedVarianceEnabled: true,
    primarySeedVarianceAmount: 1,
    primarySeedVarianceType: 'BOTH',
  });

export function assertValidRadioInfiniteSeedLifespanPolicy(
  policy: RadioInfiniteSeedLifespanPolicy,
): void {
  const {
    primarySeedBase: base,
    primarySeedVarianceEnabled: enabled,
    primarySeedVarianceAmount: amount,
    primarySeedVarianceType: type,
  } = policy;

  if (!Number.isInteger(base) || base < 1 || base > 5) {
    throw new RangeError('Primary Seed base must be an integer between 1 and 5.');
  }

  if (typeof enabled !== 'boolean') {
    throw new TypeError('Primary Seed variance must be a boolean.');
  }

  if (!Number.isInteger(amount) || amount < 1 || amount > 5) {
    throw new RangeError('Primary Seed variance amount must be an integer between 1 and 5.');
  }

  if (type !== 'LOWER' && type !== 'HIGHER' && type !== 'BOTH') {
    throw new RangeError('Unknown Primary Seed variance type.');
  }
}

export function getRadioInfiniteSeedLifespanRange(
  policy: RadioInfiniteSeedLifespanPolicy,
): RadioInfiniteSeedLifespanRange {
  assertValidRadioInfiniteSeedLifespanPolicy(policy);

  const {
    primarySeedBase: base,
    primarySeedVarianceEnabled: enabled,
    primarySeedVarianceAmount: amount,
    primarySeedVarianceType: type,
  } = policy;

  if (!enabled) {
    return { minimum: base, maximum: base };
  }

  return {
    minimum: type === 'HIGHER' ? base : Math.max(1, base - amount),
    maximum: type === 'LOWER' ? base : base + amount,
  };
}

export function sampleRadioInfiniteSeedLifespan(
  policy: RadioInfiniteSeedLifespanPolicy,
): number {
  const { minimum, maximum } =
    getRadioInfiniteSeedLifespanRange(policy);

  if (minimum === maximum) return minimum;

  return minimum + Math.floor(
    Math.random() * (maximum - minimum + 1),
  );
}
