import { HeaderHeightContext } from 'expo-router/react-navigation';
import Ionicons from '@react-native-vector-icons/ionicons/static';
import { useCallback, useContext } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BottomChrome } from '../components/BottomChrome';
import { GradientBackground } from '../components/GradientBackground';
import { RadioInfiniteCard } from '../components/settings/RadioInfiniteCard';
import { RadioInfiniteProgressionCard } from '../components/settings/RadioInfiniteProgressionCard';
import { useTheme } from '../hooks/useTheme';
import { useThemedAlert } from '../hooks/useThemedAlert';
import {
  DEFAULT_RADIO_MIN_DURATION,
  DEFAULT_RADIO_MAX_DURATION,
} from '../services/radioInfiniteDuration';
import {
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE,
} from '../services/radioInfinitePolicyDefinitions';
import { playbackSettingsStore } from '../store/playbackSettingsStore';
import { settingsStyles } from '../styles/settingsStyles';

export function SettingsRadioInfiniteScreen() {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { confirm } = useThemedAlert();

  const isDefault = playbackSettingsStore(
    (s) =>
      s.radioProgressionStyle ===
        DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE &&
      Object.keys(s.radioPolicyOverrides).length === 0 &&
      s.radioOfflineFallback === 'all' &&
      s.radioMinDuration === DEFAULT_RADIO_MIN_DURATION &&
      s.radioMaxDuration === DEFAULT_RADIO_MAX_DURATION,
  );

  const handleResetDefaults = useCallback(() => {
    confirm({
      title: t('radioInfiniteResetAllSettings'),
      message: t('radioInfiniteResetAllMessage'),
      confirmLabel: t('reset'),
      destructive: true,
      onConfirm: () => {
        playbackSettingsStore.getState().resetRadioInfiniteSettings();
      },
    });
  }, [confirm, t]);

  return (
    <GradientBackground scrollable>
      <ScrollView
        style={settingsStyles.container}
        contentContainerStyle={[
          settingsStyles.content,
          { paddingTop: headerHeight + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <RadioInfiniteProgressionCard />
        <RadioInfiniteCard />

        {!isDefault && (
          <Pressable
            accessibilityRole="button"
            onPress={handleResetDefaults}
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
              {t('radioInfiniteResetAllSettings')}
            </Text>
          </Pressable>
        )}
      </ScrollView>
      <BottomChrome withSafeAreaPadding />
    </GradientBackground>
  );
}
