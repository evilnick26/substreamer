import Ionicons from '@react-native-vector-icons/ionicons/static';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  RADIO_INFINITE_STYLE_LABELS,
  RADIO_INFINITE_PROGRESSION_STYLES,
} from '../../constants/radioInfinitePresentation';
import { useTheme } from '../../hooks/useTheme';
import {
  RADIO_INFINITE_REFILL_POLICIES,
  getRadioInfinitePolicyBounds,
  type RadioInfinitePolicyParameter,
  type RadioInfiniteProgressionStyle,
} from '../../services/radioInfinitePolicyDefinitions';
import { playbackSettingsStore } from '../../store/playbackSettingsStore';
import { settingsStyles } from '../../styles/settingsStyles';
import { DropdownRow } from './DropdownRow';
import { IntegerStepperRow } from './IntegerStepperRow';
import { SettingsSectionTitle } from './SettingsSectionTitle';

const PARAMETERS = [
  { key: 'target', label: 'radioInfiniteRefillTarget' },
  { key: 'minimum', label: 'radioInfiniteMinimumAcceptable' },
  { key: 'requestSize', label: 'radioInfiniteRequestSize' },
  { key: 'refillThreshold', label: 'radioInfiniteRefillThreshold' },
] as const;

/** Persistent progression selection and independent policy editing (#99). */
export function RadioInfiniteProgressionCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const style = playbackSettingsStore((s) => s.radioProgressionStyle);
  const setStyle = playbackSettingsStore((s) => s.setRadioProgressionStyle);

  const policy = playbackSettingsStore(
    (s) =>
      s.radioPolicyOverrides[s.radioProgressionStyle] ??
      RADIO_INFINITE_REFILL_POLICIES[s.radioProgressionStyle],
  );

  const hasOverride = playbackSettingsStore(
    (s) => s.radioPolicyOverrides[s.radioProgressionStyle] !== undefined,
  );

  const resetPolicy = playbackSettingsStore(
    (s) => s.resetRadioPolicyOverride,
  );

  const options = RADIO_INFINITE_PROGRESSION_STYLES.map((value) => ({
    value,
    label: t(RADIO_INFINITE_STYLE_LABELS[value]),
  }));

  function stepParameter(
    parameter: RadioInfinitePolicyParameter,
    delta: -1 | 1,
  ): void {
    const state = playbackSettingsStore.getState();

    // Ignore events belonging to a previously displayed style.
    if (state.radioProgressionStyle !== style) return;

    const current =
      state.radioPolicyOverrides[style] ??
      RADIO_INFINITE_REFILL_POLICIES[style];

    const bounds = getRadioInfinitePolicyBounds(parameter, current);
    const nextValue = current[parameter] + delta;

    if (
      nextValue < bounds.minimum ||
      nextValue > bounds.maximum
    ) {
      return;
    }

    state.setRadioPolicyOverride(style, {
      ...current,
      [parameter]: nextValue,
    });
  }

  return (
    <View style={settingsStyles.section}>
      <SettingsSectionTitle>
        {t('radioInfiniteProgressionStyle')}
      </SettingsSectionTitle>

      <View style={[settingsStyles.card, { backgroundColor: colors.card }]}>
        <DropdownRow<RadioInfiniteProgressionStyle>
          value={style}
          options={options}
          onChange={setStyle}
        />

        {PARAMETERS.map(({ key, label }, index) => {
          const bounds = getRadioInfinitePolicyBounds(key, policy);
          const parameterLabel = t(label);

          return (
            <IntegerStepperRow
              key={key}
              label={parameterLabel}
              value={policy[key]}
              minimum={bounds.minimum}
              maximum={bounds.maximum}
              decrementLabel={t('radioInfiniteDecrementParameter', {
                parameter: parameterLabel,
              })}
              incrementLabel={t('radioInfiniteIncrementParameter', {
                parameter: parameterLabel,
              })}
              onStep={(delta) => stepParameter(key, delta)}
              isLast={index === PARAMETERS.length - 1}
            />
          );
        })}
      </View>

      <Text
        style={[
          settingsStyles.sectionHint,
          { color: colors.textSecondary },
        ]}
      >
        {t('radioInfiniteProgressionHint')}
      </Text>

      {hasOverride && (
        <Pressable
          accessibilityRole="button"
          onPress={() => resetPolicy(style)}
          style={({ pressed }) => [
            settingsStyles.actionButton,
            { borderColor: colors.border },
            pressed && settingsStyles.pressed,
          ]}
        >
          <Ionicons
            name="refresh-outline"
            size={16}
            color={colors.textPrimary}
          />
          <Text
            style={[
              settingsStyles.actionButtonText,
              { color: colors.textPrimary },
            ]}
          >
            {t('radioInfiniteResetStyle', {
              style: t(RADIO_INFINITE_STYLE_LABELS[style]),
            })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
