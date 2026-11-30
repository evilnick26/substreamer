import Ionicons from '@react-native-vector-icons/ionicons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { settingsStyles } from '../../styles/settingsStyles';

interface IntegerStepperRowProps {
  label: string;
  value: number;
  minimum: number;
  maximum: number;
  decrementLabel: string;
  incrementLabel: string;
  onStep: (delta: -1 | 1) => void;
  isLast?: boolean;
}

/** A controlled integer setting with bounded, accessible step controls. */
export function IntegerStepperRow({
  label,
  value,
  minimum,
  maximum,
  decrementLabel,
  incrementLabel,
  onStep,
  isLast = false,
}: IntegerStepperRowProps) {
  const { colors } = useTheme();

  const canDecrement = value > minimum;
  const canIncrement = value < maximum;

  return (
    <View
      style={[
        styles.row,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.textPrimary }]}>
        {label}
      </Text>

      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={decrementLabel}
          accessibilityState={{ disabled: !canDecrement }}
          disabled={!canDecrement}
          onPress={() => onStep(-1)}
          style={({ pressed }) => [
            styles.button,
            { borderColor: colors.border },
            !canDecrement && settingsStyles.disabled,
            pressed && settingsStyles.pressed,
          ]}
        >
          <Ionicons
            name="remove"
            size={20}
            color={colors.textPrimary}
          />
        </Pressable>

        <Text
          accessibilityLabel={`${label}: ${value}`}
          style={[styles.value, { color: colors.textPrimary }]}
        >
          {value}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={incrementLabel}
          accessibilityState={{ disabled: !canIncrement }}
          disabled={!canIncrement}
          onPress={() => onStep(1)}
          style={({ pressed }) => [
            styles.button,
            { borderColor: colors.border },
            !canIncrement && settingsStyles.disabled,
            pressed && settingsStyles.pressed,
          ]}
        >
          <Ionicons
            name="add"
            size={20}
            color={colors.textPrimary}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  label: {
    flex: 1,
    fontSize: 16,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
