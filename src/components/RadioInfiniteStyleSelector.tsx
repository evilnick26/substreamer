/** Anchored Radio Infinite progression selector (#99). */

import { memo } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  RADIO_INFINITE_PROGRESSION_STYLES,
  RADIO_INFINITE_STYLE_LABELS,
} from '../constants/radioInfinitePresentation';
import { useTheme } from '../hooks/useTheme';
import type {
  RadioInfiniteProgressionStyle,
} from '../services/radioInfinitePolicyDefinitions';
import {
  RI_SELECTOR_OPTION_SIZE,
  RI_SELECTOR_PADDING,
  type SelectorRect,
} from '../utils/radioInfiniteSelectorPosition';
import { RadioInfiniteStyleIcon } from './RadioInfiniteStyleIcon';

interface RadioInfiniteStyleSelectorProps {
  position: SelectorRect;
  selectedStyle: RadioInfiniteProgressionStyle;
  onSelect: (style: RadioInfiniteProgressionStyle) => void;
  onDismiss: () => void;
}

export const RadioInfiniteStyleSelector = memo(
  function RadioInfiniteStyleSelector({
    position,
    selectedStyle,
    onSelect,
    onDismiss,
  }: RadioInfiniteStyleSelectorProps) {
    const { colors } = useTheme();
    const { t } = useTranslation();

    return (
      <Modal
        visible
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={[
          'portrait',
          'portrait-upside-down',
          'landscape-left',
          'landscape-right',
        ]}
        onRequestClose={onDismiss}
      >
        <View style={styles.container}>
          <Pressable
            testID="radio-infinite-selector-backdrop"
            style={StyleSheet.absoluteFill}
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={t('radioInfiniteDismissSelector')}
          />

          <View
            accessibilityViewIsModal
            style={[
              styles.panel,
              {
                left: position.x,
                top: position.y,
                width: position.width,
                height: position.height,
                backgroundColor: colors.card,
              },
            ]}
          >
            {RADIO_INFINITE_PROGRESSION_STYLES.map((style) => {
              const selected = style === selectedStyle;

              return (
                <Pressable
                  key={style}
                  accessibilityRole="button"
                  accessibilityLabel={
                    t(RADIO_INFINITE_STYLE_LABELS[style])
                  }
                  accessibilityState={{ selected }}
                  onPress={() => onSelect(style)}
                  style={({ pressed }) => [
                    styles.option,
                    selected && {
                      backgroundColor: colors.inputBg,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <RadioInfiniteStyleIcon
                    progressionStyle={style}
                    size={40}
                    color={
                      selected ? colors.primary : colors.textPrimary
                    }
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    flexDirection: 'row',
    padding: RI_SELECTOR_PADDING,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 8,
  },
  option: {
    width: RI_SELECTOR_OPTION_SIZE,
    height: RI_SELECTOR_OPTION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  pressed: {
    opacity: 0.6,
  },
});
