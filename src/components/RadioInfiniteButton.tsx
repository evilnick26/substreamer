/** Dedicated Now Playing Radio Infinite control (#99). */

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  RADIO_INFINITE_STYLE_LABELS,
} from '../constants/radioInfinitePresentation';
import { useTheme } from '../hooks/useTheme';
import {
  selectRadioInfiniteProgressionStyle,
} from '../services/playerService';
import type {
  RadioInfiniteProgressionStyle,
} from '../services/radioInfinitePolicyDefinitions';
import { playbackSettingsStore } from '../store/playbackSettingsStore';
import { fireAndForget } from '../utils/fireAndForget';
import {
  getRadioInfiniteSelectorPosition,
  type SelectorRect,
} from '../utils/radioInfiniteSelectorPosition';
import { RadioInfiniteStyleIcon } from './RadioInfiniteStyleIcon';
import { RadioInfiniteStyleSelector } from './RadioInfiniteStyleSelector';

interface RadioInfiniteButtonProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export const RadioInfiniteButton = memo(function RadioInfiniteButton({
  size = 28,
  style,
}: RadioInfiniteButtonProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const { top, right, bottom, left } = useSafeAreaInsets();

  const progressionStyle = playbackSettingsStore(
    (s) => s.radioProgressionStyle,
  );
  const active = playbackSettingsStore(
    (s) => s.repeatMode === 'radio',
  );

  const anchorRef = useRef<View>(null);
  const measurementGeneration = useRef(0);
  const [position, setPosition] = useState<SelectorRect | null>(null);

  const dismiss = useCallback(() => {
    measurementGeneration.current += 1;
    setPosition(null);
  }, []);

  // Invalidate pending measurements and close an existing selector
  // when the available window changes.
  useEffect(() => {
    dismiss();

    return () => {
      measurementGeneration.current += 1;
    };
  }, [width, height, top, right, bottom, left, dismiss]);

  const openSelector = useCallback(() => {
    const generation = ++measurementGeneration.current;

    anchorRef.current?.measureInWindow((x, y, w, h) => {
      if (generation !== measurementGeneration.current) return;

      if (
        ![x, y, w, h].every(Number.isFinite) ||
        w <= 0 ||
        h <= 0
      ) {
        return;
      }

      setPosition(
        getRadioInfiniteSelectorPosition(
          { x, y, width: w, height: h },
          { width, height },
          { top, right, bottom, left },
        ),
      );
    });
  }, [width, height, top, right, bottom, left]);

  const handleSelect = useCallback(
    (selectedStyle: RadioInfiniteProgressionStyle) => {
      dismiss();

      fireAndForget(
        selectRadioInfiniteProgressionStyle(selectedStyle),
        'radio-infinite-style-selection',
      );
    },
    [dismiss],
  );

  return (
    <>
      <Pressable
        ref={anchorRef}
        collapsable={false}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t(
          active
            ? 'radioInfiniteControlActive'
            : 'radioInfiniteControlInactive',
          {
            style: t(
              RADIO_INFINITE_STYLE_LABELS[progressionStyle],
            ),
          },
        )}
        accessibilityState={{ expanded: position !== null }}
        onPress={openSelector}
        style={({ pressed }) => [
          style,
          pressed && { opacity: 0.6 },
        ]}
      >
        <RadioInfiniteStyleIcon
          progressionStyle={progressionStyle}
          size={size}
          color={active ? colors.primary : colors.textSecondary}
        />
      </Pressable>

      {position !== null && (
        <RadioInfiniteStyleSelector
          position={position}
          selectedStyle={progressionStyle}
          onSelect={handleSelect}
          onDismiss={dismiss}
        />
      )}
    </>
  );
});
