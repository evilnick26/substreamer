import { useIsFocused } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CachedImage } from '../components/CachedImage';
import { MarqueeText } from '../components/MarqueeText';
import { EmptyState } from '../components/EmptyState';
import { ResumeBookmarksSection } from '../components/ResumeBookmarksSection';
import { useTheme } from '../hooks/useTheme';
import { albumListsStore } from '../store/albumListsStore';
import { connectivityStore } from '../store/connectivityStore';
import { offlineModeStore } from '../store/offlineModeStore';
import { layoutPreferencesStore } from '../store/layoutPreferencesStore';
import { formatAddedDate } from '../utils/dateFormat';
import type { AlbumID3 } from '../services/subsonicService';

export function HomeScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const focused = useIsFocused();
  const offlineMode = offlineModeStore((s) => s.offlineMode);
  const hasConnection = connectivityStore((s) => s.hasConnection);
  const offline = offlineMode || !hasConnection;
  const albums = albumListsStore((s) => s.recentlyAdded);
  const insets = useSafeAreaInsets();
  const dateFormat = layoutPreferencesStore((s) => s.dateFormat);
  const showAlbumVersion = layoutPreferencesStore((s) => s.showAlbumVersion);
  const [logoWidth, setLogoWidth] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);

  const handleRefresh = useCallback(async () => {
    if (offline || refreshInProgress.current) return;
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      const success = await albumListsStore.getState().refreshRecentlyAdded(20);
      if (success) setStatus('ready');
      else if (albumListsStore.getState().recentlyAdded.length === 0) setStatus('error');
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  }, [offline]);

  useEffect(() => {
    if (!focused || offline) return;
    let active = true;
    setStatus('loading');
    albumListsStore.getState().refreshRecentlyAdded(20).then((success) => {
      if (active) setStatus(success ? 'ready' : 'error');
    });
    return () => { active = false; };
  }, [focused, offline, retry]);

  const openUpdates = async () => {
    try {
      await Linking.openURL('https://updates.sancti.fi');
    } catch {
      Alert.alert(
        'Unable to open Updates',
        "The Updates website couldn't be opened in your browser."
      );
    }
  };

  const groups = new Map<string, AlbumID3[]>();
  for (const album of albums.slice(0, 20)) {
    const date = formatAddedDate(album.created, dateFormat);
    const group = groups.get(date);
    if (group) group.push(album);
    else groups.set(date, [album]);
  }

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          enabled={!offline}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      contentContainerStyle={{
      paddingTop: insets.top + 12,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: 24,
      }}>
      <View
        style={styles.logoContainer}
        onLayout={(event) => setLogoWidth(event.nativeEvent.layout.width)}
      >
        <Image
          source={require('../../assets/branding/sanctifi-horizontal-transparent.png')}
          accessibilityLabel="sancti.fi / Radio Infinite"
          resizeMode="contain"
          style={{ width: logoWidth, height: logoWidth * 261 / 1263 }}
        />
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="sancti.fi Updates"
        onPress={openUpdates}
        style={styles.updatesLink}
      >
        <Text style={styles.updatesText}>sancti.fi Updates ↗</Text>
      </Pressable>
      <ResumeBookmarksSection />
      <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('recentlyUploaded')}</Text>
      {offline ? (
        <Text style={[styles.notice, { color: colors.textSecondary }]}>{t('homeAlbumsOffline')}</Text>
      ) : status === 'loading' ? (
        <ActivityIndicator accessibilityLabel={t('loading')} color={colors.primary} />
      ) : status === 'error' ? (
        <View style={styles.notice}>
          <Text style={{ color: colors.textSecondary }}>{t('homeAlbumsError')}</Text>
          <Pressable accessibilityRole="button" onPress={() => setRetry((value) => value + 1)}>
            <Text style={{ color: colors.primary }}>{t('retry')}</Text>
          </Pressable>
        </View>
      ) : albums.length === 0 ? (
        <EmptyState icon="albums-outline" title={t('homeAlbumsEmpty')} />
      ) : null}
      {Array.from(groups, ([date, group]) => (
        <View key={date}>
          <Text accessibilityRole="header" style={[styles.dateHeading, { color: colors.textSecondary }]}>
            {date === '—' ? t('homeAddedDateUnavailable') : date}
          </Text>
          {group.map((album) => (
            <Pressable
              key={album.id}
              accessibilityRole="button"
              onPress={() => router.push(`/album/${album.id}`)}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
            >
              <CachedImage coverArtId={album.coverArt} size={150} style={styles.cover} resizeMode="cover" />
              <View style={styles.text}>
                <Text numberOfLines={1} style={[styles.artist, { color: colors.textSecondary }]}>
                  {album.artist ?? t('unknownArtist')}
                </Text>
                <View style={styles.titleContainer}>
                  <MarqueeText style={[styles.title, { color: colors.textPrimary }]}>
                    {showAlbumVersion && album.version?.trim() ? (
                      <>
                        {album.name}
                        <Text style={[styles.releaseMeta, { color: colors.textSecondary }]}>
                          {` ${album.version.trim()}`}
                        </Text>
                      </>
                    ) : album.name}
                  </MarqueeText>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  logoContainer: { marginHorizontal: 16, marginBottom: 24 },
  updatesLink: { marginHorizontal: 16, marginBottom: 20, alignSelf: 'center' },
  updatesText: { fontSize: 22, fontWeight: '600', color: '#909090', textAlign: 'center' },
  dateHeading: { fontSize: 14, fontWeight: '600', marginHorizontal: 16, marginTop: 12, marginBottom: 4 },
  heading: { fontSize: 22, fontWeight: '600', marginHorizontal: 16, marginBottom: 12 },
  notice: { marginHorizontal: 16, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  cover: { width: 48, height: 48, borderRadius: 6 },
  text: { flex: 1, marginLeft: 12 },
  artist: { fontSize: 14 },
  titleContainer: { marginTop: 2 },
  title: { fontSize: 16, fontWeight: '600' },
  releaseMeta: { fontSize: 14, fontWeight: '400' },
});
