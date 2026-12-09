import { Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../hooks/useTheme';
import { playbackSettingsStore } from '../../store/playbackSettingsStore';
import { settingsStyles } from '../../styles/settingsStyles';
import { SettingsSectionTitle } from './SettingsSectionTitle';

export function QueueNavigationCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const enabled = playbackSettingsStore((s) => s.autoCentreQueue);
  const setEnabled = playbackSettingsStore((s) => s.setAutoCentreQueue);

  return (
    <View style={settingsStyles.section}>
      <SettingsSectionTitle>
        {t('queueNavigation', { defaultValue: 'Queue Navigation' })}
      </SettingsSectionTitle>
      <View style={[settingsStyles.card, { backgroundColor: colors.card }]}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 16,
          gap: 12,
        }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
              {t('autoCentreQueue', {
                defaultValue: 'Automatically scroll to playing song',
              })}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {t('autoCentreQueueDescription', {
                defaultValue: 'Centre the currently playing song when opening the Queue.',
              })}
            </Text>
          </View>
          <Switch
            accessibilityLabel={t('autoCentreQueue', {
              defaultValue: 'Automatically scroll to playing song',
            })}
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>
    </View>
  );
}
