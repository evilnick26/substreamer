/** Issue #88: Radio Infinite refill progression policies. */

export type RadioInfiniteProgressionStyle =
  | 'spontaneous'
  | 'adventurous'
  | 'balanced'
  | 'considered';

export interface RadioInfiniteRefillPolicy {
  readonly target: number;
  readonly minimum: number;
  readonly requestSize: number;
}

export const RADIO_INFINITE_REFILL_POLICIES: Readonly<
  Record<
    RadioInfiniteProgressionStyle,
    Readonly<RadioInfiniteRefillPolicy>
  >
> = {
  spontaneous: {
    target: 3,
    minimum: 3,
    requestSize: 8,
  },
  adventurous: {
    target: 5,
    minimum: 3,
    requestSize: 10,
  },
  balanced: {
    target: 10,
    minimum: 5,
    requestSize: 20,
  },
  considered: {
    target: 15,
    minimum: 10,
    requestSize: 30,
  },
};

export const DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE:
  RadioInfiniteProgressionStyle = 'balanced';

export const DEFAULT_RADIO_INFINITE_REFILL_POLICY =
  RADIO_INFINITE_REFILL_POLICIES[
    DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE
  ];

/**
 * Issue #88: in-memory progression selection.
 * User-facing selection and persistence are deferred to #99.
 */
let activeProgressionStyle: RadioInfiniteProgressionStyle =
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE;

export function getRadioInfiniteProgressionStyle():
  RadioInfiniteProgressionStyle {
  return activeProgressionStyle;
}

export function setRadioInfiniteProgressionStyle(
  style: RadioInfiniteProgressionStyle,
): void {
  activeProgressionStyle = style;
}
