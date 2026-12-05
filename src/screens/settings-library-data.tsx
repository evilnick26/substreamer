import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { ScrollView } from 'react-native';

import { BottomChrome } from '../components/BottomChrome';
import { GradientBackground } from '../components/GradientBackground';
import { BackupRestoreCard } from '../components/settings/BackupRestoreCard';
import { LibrarySyncCard } from '../components/settings/LibrarySyncCard';
import { SharesCard } from '../components/settings/SharesCard';
import { settingsStyles } from '../styles/settingsStyles';

export function SettingsLibraryDataScreen() {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  return (
    <GradientBackground scrollable>
      <ScrollView
        style={settingsStyles.container}
        contentContainerStyle={[settingsStyles.content, { paddingTop: headerHeight + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <LibrarySyncCard />
        {/* sancti.fi #084: Listening History hidden pending #111. */}
        <BackupRestoreCard />
        <SharesCard />
      </ScrollView>
      <BottomChrome withSafeAreaPadding />
    </GradientBackground>
  );
}
