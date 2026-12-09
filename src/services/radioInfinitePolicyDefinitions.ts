/** Issues #88/#99: Pure Radio Infinite policy definitions and validation. */

import {
  DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  assertValidRadioInfiniteSeedLifespanPolicy,
  type RadioInfiniteSeedLifespanPolicy,
} from './radioInfiniteSeedLifespan';

export type RadioInfiniteProgressionStyle =
  | 'spontaneous'
  | 'adventurous'
  | 'balanced'
  | 'considered'
  | 'user-defined';

export interface RadioInfiniteRefillPolicy
  extends RadioInfiniteSeedLifespanPolicy {
  readonly target: number;
  readonly minimum: number;
  readonly requestSize: number;
  readonly refillThreshold: number;
}

export type RadioInfinitePolicyParameter = {
  [K in keyof RadioInfiniteRefillPolicy]:
    RadioInfiniteRefillPolicy[K] extends number ? K : never;
}[keyof RadioInfiniteRefillPolicy];

export interface RadioInfinitePolicyBounds {
  readonly minimum: number;
  readonly maximum: number;
}

/**
 * Shared parameter constraints for policy validation and Settings controls.
 * Target and minimum are interdependent.
 */
export function getRadioInfinitePolicyBounds(
  parameter: RadioInfinitePolicyParameter,
  policy: RadioInfiniteRefillPolicy,
): RadioInfinitePolicyBounds {
  switch (parameter) {
    case 'target':
      return { minimum: Math.max(1, policy.minimum), maximum: 30 };
    case 'minimum':
      return { minimum: 1, maximum: policy.target };
    case 'requestSize':
      return { minimum: 1, maximum: 30 };
    case 'refillThreshold':
      return { minimum: 0, maximum: 15 };
    case 'primarySeedBase':
    case 'primarySeedVarianceAmount':
      return { minimum: 1, maximum: 5 };
  }
}

/**
 * Immutable factory defaults.
 * User-defined starts with Balanced's factory values but is independent.
 */
export const RADIO_INFINITE_REFILL_POLICIES: Readonly<
  Record<
    RadioInfiniteProgressionStyle,
    Readonly<RadioInfiniteRefillPolicy>
  >
> = Object.freeze({
  spontaneous: Object.freeze({
    target: 3,
    minimum: 3,
    requestSize: 8,
    refillThreshold: 1,
    ...DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  }),
  adventurous: Object.freeze({
    target: 5,
    minimum: 3,
    requestSize: 10,
    refillThreshold: 2,
    ...DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  }),
  balanced: Object.freeze({
    target: 10,
    minimum: 5,
    requestSize: 20,
    refillThreshold: 3,
    ...DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  }),
  considered: Object.freeze({
    target: 15,
    minimum: 10,
    requestSize: 30,
    refillThreshold: 4,
    ...DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  }),
  'user-defined': Object.freeze({
    target: 10,
    minimum: 5,
    requestSize: 20,
    refillThreshold: 3,
    ...DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  }),
});

export const DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE:
  RadioInfiniteProgressionStyle = 'balanced';

export const DEFAULT_RADIO_INFINITE_REFILL_POLICY =
  RADIO_INFINITE_REFILL_POLICIES[
    DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE
  ];

export function assertValidProgressionStyle(
  style: RadioInfiniteProgressionStyle,
): void {
  if (
    !Object.prototype.hasOwnProperty.call(
      RADIO_INFINITE_REFILL_POLICIES,
      style,
    )
  ) {
    throw new RangeError('Unknown Radio Infinite progression style.');
  }
}

function assertIntegerInRange(
  name: string,
  value: number,
  minimum: number,
  maximum: number,
): void {
  if (
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new RangeError(
      `${name} must be an integer between ${minimum} and ${maximum}.`,
    );
  }
}

/** Validate, copy and freeze a complete replacement policy. */
export function createRadioInfiniteRefillPolicy(
  policy: RadioInfiniteRefillPolicy,
): RadioInfiniteRefillPolicy {
  const replacement = {
    target: policy.target,
    minimum: policy.minimum,
    requestSize: policy.requestSize,
    refillThreshold: policy.refillThreshold,
    primarySeedBase: policy.primarySeedBase,
    primarySeedVarianceEnabled: policy.primarySeedVarianceEnabled,
    primarySeedVarianceAmount: policy.primarySeedVarianceAmount,
    primarySeedVarianceType: policy.primarySeedVarianceType,
  };

  const parameters = [
    ['target', 'Refill target'],
    ['minimum', 'Minimum acceptable'],
    ['requestSize', 'AMA request size'],
    ['refillThreshold', 'Refill threshold'],
  ] as const;

  for (const [parameter, label] of parameters) {
    const bounds = getRadioInfinitePolicyBounds(parameter, replacement);

    assertIntegerInRange(
      label,
      replacement[parameter],
      bounds.minimum,
      bounds.maximum,
    );
  }

  assertValidRadioInfiniteSeedLifespanPolicy(replacement);

  return Object.freeze(replacement);
}
