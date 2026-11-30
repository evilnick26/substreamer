/** Issues #88/#99: Radio Infinite progression policy interface. */

import {
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE,
  RADIO_INFINITE_REFILL_POLICIES,
  assertValidProgressionStyle,
  createRadioInfiniteRefillPolicy,
  type RadioInfiniteProgressionStyle,
  type RadioInfiniteRefillPolicy,
} from './radioInfinitePolicyDefinitions';

export {
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE,
  DEFAULT_RADIO_INFINITE_REFILL_POLICY,
  RADIO_INFINITE_REFILL_POLICIES,
} from './radioInfinitePolicyDefinitions';

export type {
  RadioInfiniteProgressionStyle,
  RadioInfiniteRefillPolicy,
} from './radioInfinitePolicyDefinitions';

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

  policyOverrides.set(
    style,
    createRadioInfiniteRefillPolicy(policy),
  );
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
