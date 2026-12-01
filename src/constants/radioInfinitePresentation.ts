/** Shared Radio Infinite presentation definitions (#99). */

import type {
  RadioInfiniteProgressionStyle,
} from '../services/radioInfinitePolicyDefinitions';

export const RADIO_INFINITE_STYLE_LABELS = {
  spontaneous: 'radioInfiniteStyleSpontaneous',
  adventurous: 'radioInfiniteStyleAdventurous',
  balanced: 'radioInfiniteStyleBalanced',
  considered: 'radioInfiniteStyleConsidered',
  'user-defined': 'radioInfiniteStyleUserDefined',
} as const satisfies Record<RadioInfiniteProgressionStyle, string>;

export const RADIO_INFINITE_STYLE_LETTERS = {
  spontaneous: 'S',
  adventurous: 'A',
  balanced: 'B',
  considered: 'C',
  'user-defined': 'U',
} as const satisfies Record<RadioInfiniteProgressionStyle, string>;

export const RADIO_INFINITE_PROGRESSION_STYLES = [
  'spontaneous',
  'adventurous',
  'balanced',
  'considered',
  'user-defined',
] as const satisfies readonly RadioInfiniteProgressionStyle[];
