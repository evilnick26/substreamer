/** Issues #88/#99: Radio Infinite progression policy interface. */

import {
  RADIO_INFINITE_REFILL_POLICIES,
  assertValidProgressionStyle,
  type RadioInfiniteProgressionStyle,
  type RadioInfiniteRefillPolicy,
} from './radioInfinitePolicyDefinitions';
import { playbackSettingsStore } from '../store/playbackSettingsStore';

export {
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE,
  DEFAULT_RADIO_INFINITE_REFILL_POLICY,
  RADIO_INFINITE_REFILL_POLICIES,
} from './radioInfinitePolicyDefinitions';

export type {
  RadioInfiniteProgressionStyle,
  RadioInfiniteRefillPolicy,
} from './radioInfinitePolicyDefinitions';

export function getRadioInfiniteProgressionStyle():
  RadioInfiniteProgressionStyle {
  return playbackSettingsStore.getState().radioProgressionStyle;
}

export function setRadioInfiniteProgressionStyle(
  style: RadioInfiniteProgressionStyle,
): void {
  playbackSettingsStore.getState().setRadioProgressionStyle(style);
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
    playbackSettingsStore.getState().radioPolicyOverrides[style] ??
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
  playbackSettingsStore.getState().setRadioPolicyOverride(style, policy);
}

export function resetRadioInfiniteRefillPolicy(
  style: RadioInfiniteProgressionStyle,
): void {
  playbackSettingsStore.getState().resetRadioPolicyOverride(style);
}

export function resetAllRadioInfiniteRefillPolicies(): void {
  playbackSettingsStore.getState().resetAllRadioPolicyOverrides();
}
