/** Issue #88: Radio Infinite refill progression policies. */

export type RadioInfiniteProgressionStyle =
  | 'spontaneous'
  | 'adventurous'
  | 'balanced'
  | 'considered'
  | 'user-defined';

export interface RadioInfiniteRefillPolicy {
  readonly target: number;
  readonly minimum: number;
  readonly requestSize: number;
  readonly refillThreshold: number;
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
  }),
  adventurous: Object.freeze({
    target: 5,
    minimum: 3,
    requestSize: 10,
    refillThreshold: 2,
  }),
  balanced: Object.freeze({
    target: 10,
    minimum: 5,
    requestSize: 20,
    refillThreshold: 3,
  }),
  considered: Object.freeze({
    target: 15,
    minimum: 10,
    requestSize: 30,
    refillThreshold: 4,
  }),
  'user-defined': Object.freeze({
    target: 10,
    minimum: 5,
    requestSize: 20,
    refillThreshold: 3,
  }),
});

export const DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE:
  RadioInfiniteProgressionStyle = 'balanced';

export const DEFAULT_RADIO_INFINITE_REFILL_POLICY =
  RADIO_INFINITE_REFILL_POLICIES[
    DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE
  ];

/**
 * Issue #88: in-memory progression selection and policy overrides.
 * User-facing selection and persistence are deferred to #99.
 */
let activeProgressionStyle: RadioInfiniteProgressionStyle =
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE;

const policyOverrides = new Map<
  RadioInfiniteProgressionStyle,
  RadioInfiniteRefillPolicy
>();

function assertValidProgressionStyle(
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

export function getRadioInfiniteProgressionStyle():
  RadioInfiniteProgressionStyle {
  return activeProgressionStyle;
}

export function setRadioInfiniteProgressionStyle(
  style: RadioInfiniteProgressionStyle,
): void {
  assertValidProgressionStyle(style);
  activeProgressionStyle = style;
}

/**
 * Return an immutable effective policy.
 * Replacing an override never mutates an existing refill snapshot.
 */
export function getRadioInfiniteRefillPolicy(
  style: RadioInfiniteProgressionStyle,
): RadioInfiniteRefillPolicy {
  assertValidProgressionStyle(style);

  return (
    policyOverrides.get(style) ??
    RADIO_INFINITE_REFILL_POLICIES[style]
  );
}

/**
 * Validate a complete replacement policy before publishing it.
 * Invalid updates leave the previous effective policy untouched.
 */
export function setRadioInfiniteRefillPolicy(
  style: RadioInfiniteProgressionStyle,
  policy: RadioInfiniteRefillPolicy,
): void {
  assertValidProgressionStyle(style);

  const replacement = {
    target: policy.target,
    minimum: policy.minimum,
    requestSize: policy.requestSize,
    refillThreshold: policy.refillThreshold,
  };

  assertIntegerInRange('Refill target', replacement.target, 1, 30);
  assertIntegerInRange(
    'Minimum acceptable',
    replacement.minimum,
    1,
    replacement.target,
  );
  assertIntegerInRange(
    'AMA request size',
    replacement.requestSize,
    1,
    30,
  );
  assertIntegerInRange(
    'Refill threshold',
    replacement.refillThreshold,
    0,
    15,
  );

  policyOverrides.set(style, Object.freeze(replacement));
}

export function resetRadioInfiniteRefillPolicy(
  style: RadioInfiniteProgressionStyle,
): void {
  assertValidProgressionStyle(style);
  policyOverrides.delete(style);
}

export function resetAllRadioInfiniteRefillPolicies(): void {
  policyOverrides.clear();
}
