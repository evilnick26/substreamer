import Ionicons from '@react-native-vector-icons/ionicons/static';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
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
  type RadioInfiniteRefillPolicy,
  type RadioInfiniteProgressionStyle,
} from '../../services/radioInfinitePolicyDefinitions';
import {
  getRadioInfiniteSeedLifespanRange,
  type RadioInfiniteSeedVarianceType,
} from '../../services/radioInfiniteSeedLifespan';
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

interface ProgressionStyleCardProps {
  style: RadioInfiniteProgressionStyle;
  selected: boolean;
  expanded: boolean;
  onSelect: () => void;
  onToggle: () => void;
}

/** A policy editor bound to its own style, independently of selection. */
function ProgressionStyleCard({
  style,
  selected,
  expanded,
  onSelect,
  onToggle,
}: ProgressionStyleCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const label = t(RADIO_INFINITE_STYLE_LABELS[style]);

  const policy = playbackSettingsStore(
    (s) =>
      s.radioPolicyOverrides[style] ??
      RADIO_INFINITE_REFILL_POLICIES[style],
  );

  const hasOverride = playbackSettingsStore(
    (s) => s.radioPolicyOverrides[style] !== undefined,
  );

  const resetPolicy = playbackSettingsStore(
    (s) => s.resetRadioPolicyOverride,
  );

  const lifespanRange = getRadioInfiniteSeedLifespanRange(policy);

  function updateLifespan(
    patch: Partial<Pick<
      RadioInfiniteRefillPolicy,
      | 'primarySeedVarianceEnabled'
      | 'primarySeedVarianceType'
    >>,
  ): void {
    const state = playbackSettingsStore.getState();
    const current =
      state.radioPolicyOverrides[style] ??
      RADIO_INFINITE_REFILL_POLICIES[style];

    state.setRadioPolicyOverride(style, {
      ...current,
      ...patch,
    });
  }

  function stepParameter(
    parameter: RadioInfinitePolicyParameter,
    delta: -1 | 1,
  ): void {
    const state = playbackSettingsStore.getState();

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
    <View
      style={[
        settingsStyles.card,
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="radio"
          accessibilityLabel={t('radioInfiniteSelectStyle', { style: label })}
          accessibilityState={{ checked: selected }}
          onPress={onSelect}
          style={({ pressed }) => [
            styles.selection,
            pressed && settingsStyles.pressed,
          ]}
        >
          <Ionicons
            name={selected ? 'radio-button-on' : 'radio-button-off'}
            size={24}
            color={selected ? colors.primary : colors.textSecondary}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('radioInfiniteConfigureStyle', { style: label })}
          accessibilityState={{ expanded }}
          onPress={onToggle}
          style={({ pressed }) => [
            styles.expansion,
            pressed && settingsStyles.pressed,
          ]}
        >
          <View style={styles.heading}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>
              {label}
            </Text>
            {selected && (
              <Text style={[styles.selectedLabel, { color: colors.primary }]}>
                {t('radioInfiniteSelectedStyle')}
              </Text>
            )}
          </View>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>

      {expanded && (
        <View
          testID={`radio-infinite-policy-${style}`}
          style={[
            styles.body,
            { borderTopColor: colors.border },
          ]}
        >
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

          <View
            style={[
              styles.lifespanSection,
              { borderTopColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.lifespanTitle,
                { color: colors.textPrimary },
              ]}
            >
              {t('radioInfinitePrimarySeedLifespan')}
            </Text>

            <IntegerStepperRow
              label={t('radioInfinitePrimarySeedBase')}
              value={policy.primarySeedBase}
              minimum={getRadioInfinitePolicyBounds(
                'primarySeedBase', policy,
              ).minimum}
              maximum={getRadioInfinitePolicyBounds(
                'primarySeedBase', policy,
              ).maximum}
              decrementLabel={t('radioInfiniteDecrementParameter', {
                parameter: t('radioInfinitePrimarySeedBase'),
              })}
              incrementLabel={t('radioInfiniteIncrementParameter', {
                parameter: t('radioInfinitePrimarySeedBase'),
              })}
              onStep={(delta) => stepParameter('primarySeedBase', delta)}
            />

            <View style={styles.varianceRow}>
              <Text style={[styles.varianceLabel, {
                color: colors.textPrimary,
              }]}>
                {t('radioInfinitePrimarySeedVariance')}
              </Text>
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('radioInfinitePrimarySeedVariance')}
                value={policy.primarySeedVarianceEnabled}
                onValueChange={(enabled) => updateLifespan({
                  primarySeedVarianceEnabled: enabled,
                })}
                trackColor={{ true: colors.primary }}
              />
            </View>

            {policy.primarySeedVarianceEnabled && (
              <>
                <IntegerStepperRow
                  label={t('radioInfinitePrimarySeedVarianceAmount')}
                  value={policy.primarySeedVarianceAmount}
                  minimum={getRadioInfinitePolicyBounds(
                    'primarySeedVarianceAmount', policy,
                  ).minimum}
                  maximum={getRadioInfinitePolicyBounds(
                    'primarySeedVarianceAmount', policy,
                  ).maximum}
                  decrementLabel={t('radioInfiniteDecrementParameter', {
                    parameter: t('radioInfinitePrimarySeedVarianceAmount'),
                  })}
                  incrementLabel={t('radioInfiniteIncrementParameter', {
                    parameter: t('radioInfinitePrimarySeedVarianceAmount'),
                  })}
                  onStep={(delta) => stepParameter(
                    'primarySeedVarianceAmount', delta,
                  )}
                />

                <DropdownRow<RadioInfiniteSeedVarianceType>
                  label={t('radioInfinitePrimarySeedVarianceDirection')}
                  value={policy.primarySeedVarianceType}
                  options={[
                    {
                      value: 'LOWER',
                      label: t('radioInfinitePrimarySeedVarianceLower'),
                    },
                    {
                      value: 'BOTH',
                      label: t('radioInfinitePrimarySeedVarianceBoth'),
                    },
                    {
                      value: 'HIGHER',
                      label: t('radioInfinitePrimarySeedVarianceHigher'),
                    },
                  ]}
                  onChange={(value) => updateLifespan({
                    primarySeedVarianceType: value,
                  })}
                  isLast
                />
              </>
            )}

            <Text
              accessibilityLiveRegion="polite"
              style={[
                settingsStyles.sectionHint,
                styles.lifespanSummary,
                { color: colors.textSecondary },
              ]}
            >
              {lifespanRange.minimum === lifespanRange.maximum
                ? t('radioInfinitePrimarySeedLifespanFixed', {
                    lifespan: lifespanRange.minimum,
                  })
                : t('radioInfinitePrimarySeedLifespanRandom', {
                    minimum: lifespanRange.minimum,
                    maximum: lifespanRange.maximum,
                  })}
            </Text>
          </View>

          {hasOverride && (
            <View style={styles.resetContainer}>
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
                  {t('radioInfiniteResetStyle', { style: label })}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** Persistent style selection with independent, transient card expansion. */
export function RadioInfiniteProgressionCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const selectedStyle = playbackSettingsStore(
    (s) => s.radioProgressionStyle,
  );
  const setStyle = playbackSettingsStore(
    (s) => s.setRadioProgressionStyle,
  );

  const [expandedStyles, setExpandedStyles] = useState<
    RadioInfiniteProgressionStyle[]
  >(() => [selectedStyle]);

  function toggleStyle(style: RadioInfiniteProgressionStyle): void {
    setExpandedStyles((current) =>
      current.includes(style)
        ? current.filter((value) => value !== style)
        : [...current, style],
    );
  }

  return (
    <View style={settingsStyles.section}>
      <SettingsSectionTitle>
        {t('radioInfiniteProgressionStyle')}
      </SettingsSectionTitle>

      <Text
        style={[
          settingsStyles.sectionHint,
          styles.hint,
          { color: colors.textSecondary },
        ]}
      >
        {t('radioInfiniteProgressionHint')}
      </Text>

      <View style={styles.cards}>
        {RADIO_INFINITE_PROGRESSION_STYLES.map((style) => (
          <ProgressionStyleCard
            key={style}
            style={style}
            selected={style === selectedStyle}
            expanded={expandedStyles.includes(style)}
            onSelect={() => setStyle(style)}
            onToggle={() => toggleStyle(style)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: {
    gap: 8,
  },
  card: {
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  selection: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expansion: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: 8,
    gap: 8,
  },
  heading: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  selectedLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  body: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lifespanSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  lifespanTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 16,
    marginBottom: 4,
  },
  varianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 48,
    gap: 8,
  },
  varianceLabel: {
    flex: 1,
    fontSize: 16,
  },
  lifespanSummary: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  resetContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  hint: {
    marginBottom: 12,
  },
});
