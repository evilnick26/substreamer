import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { ScrollView } from 'react-native';

import { BottomChrome } from '../components/BottomChrome';
import { GradientBackground } from '../components/GradientBackground';
import { RadioInfiniteCard } from '../components/settings/RadioInfiniteCard';
import { RadioInfiniteProgressionCard } from '../components/settings/RadioInfiniteProgressionCard';
import { settingsStyles } from '../styles/settingsStyles';

export function SettingsRadioInfiniteScreen() {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  return (
    <GradientBackground scrollable>
      <ScrollView
        style={settingsStyles.container}
        contentContainerStyle={[settingsStyles.content, { paddingTop: headerHeight + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <RadioInfiniteProgressionCard />
        <RadioInfiniteCard />
      </ScrollView>
      <BottomChrome withSafeAreaPadding />
    </GradientBackground>
  );
}
