/**
 * Radio Infinite progression glyph (#99).
 *
 * The progression letter is the primary visual information.
 * The infinity outline provides supporting Radio Infinite identity.
 */

import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';

import {
  RADIO_INFINITE_STYLE_LETTERS,
} from '../constants/radioInfinitePresentation';
import { useTransitionComplete } from '../hooks/useTransitionComplete';
import type {
  RadioInfiniteProgressionStyle,
} from '../services/radioInfinitePolicyDefinitions';

export interface RadioInfiniteStyleIconProps {
  progressionStyle: RadioInfiniteProgressionStyle;
  size?: number;
  color: string;
}

const INFINITY_OUTLINE =
  'M30 34 C17 20 5 34 5 50 C5 66 17 80 30 66 ' +
  'M70 34 C83 20 95 34 95 50 C95 66 83 80 70 66';

export const RadioInfiniteStyleIcon = memo(function RadioInfiniteStyleIcon({
  progressionStyle,
  size = 28,
  color,
}: RadioInfiniteStyleIconProps) {
  // Match SkipIntervalButton's iOS Fabric SVG mount protection.
  const transitionComplete = useTransitionComplete();

  if (!transitionComplete) {
    return <View style={{ width: size, height: size }} />;
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessible={false}
    >
      <Path
        d={INFINITY_OUTLINE}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.65}
      />
      <SvgText
        x={50}
        y={73}
        textAnchor="middle"
        fontSize={66}
        fontWeight="800"
        fill={color}
      >
        {RADIO_INFINITE_STYLE_LETTERS[progressionStyle]}
      </SvgText>
    </Svg>
  );
});
