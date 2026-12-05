jest.mock('../../store/persistence/kvStorage', () => require('../../store/persistence/__mocks__/kvStorage'));

import React from 'react';
import { act, render } from '@testing-library/react-native';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    colors: {
      background: '#000',
      card: '#111',
      textPrimary: '#fff',
      textSecondary: '#888',
      border: '#333',
      primary: '#1D9BF0',
      red: '#e91429',
      orange: '#FF9500',
      partialDownload: '#FF9500',
    },
  }),
}));

jest.mock('../../hooks/useIsStarred', () => ({ useIsStarred: () => false }));
jest.mock('../../hooks/useRating', () => ({ useRating: () => 0 }));
jest.mock('../../services/musicCacheService', () => ({
  getLocalTrackUri: jest.fn(() => null),
  getTrackQueueStatus: jest.fn(() => null),
}));

jest.mock('../MarqueeText', () => {
  const { Text } = require('react-native');
  return {
    MarqueeText: ({ children, style }: any) => (
      <Text testID="release-title" style={style} numberOfLines={1}>
        {children}
      </Text>
    ),
  };
});

jest.mock('../CachedImage', () => {
  const { View } = require('react-native');
  return { CachedImage: () => <View /> };
});

jest.mock('../DownloadedIcon', () => {
  const { Text } = require('react-native');
  return {
    DownloadedIcon: (props: { circleColor: string }) => (
      <Text>DownloadedIcon:{props.circleColor}</Text>
    ),
  };
});

jest.mock('../LongPressable', () => {
  const { View } = require('react-native');
  return { LongPressable: ({ children }: any) => <View>{children}</View> };
});

jest.mock('../StarRating', () => {
  const { View } = require('react-native');
  return { StarRatingDisplay: () => <View /> };
});

import { AlbumCard } from '../AlbumCard';
import { musicCacheStore } from '../../store/musicCacheStore';
import { layoutPreferencesStore } from '../../store/layoutPreferencesStore';
import type { AlbumID3 } from '../../services/subsonicService';

const album: AlbumID3 = {
  id: 'a1',
  name: 'Test Album',
  songCount: 10,
  duration: 3600,
  created: '2024-01-01',
} as unknown as AlbumID3;

beforeEach(() => {
  layoutPreferencesStore.getState().setShowAlbumVersion(true);
  musicCacheStore.setState({ cachedItems: {}, downloadQueue: [] } as any);
});

describe('AlbumCard', () => {
  it('displays version after the album title without adding year', () => {
    const { getByTestId, getByText, queryByText } = render(
      <AlbumCard album={{
        ...album,
        artist: 'The Beautiful South',
        year: 2024,
        version: 'Special Edition',
      }} />
    );
    expect(getByTestId('release-title')).toHaveTextContent(
      /^Test Album Special Edition$/
    );
    expect(getByText('The Beautiful South')).toBeTruthy();
    expect(queryByText(/2024/)).toBeNull();
  });

  it('respects the shared album version visibility preference', () => {
    layoutPreferencesStore.getState().setShowAlbumVersion(false);
    const { getByTestId, queryByText } = render(
      <AlbumCard album={{ ...album, version: 'Special Edition' }} />
    );
    expect(getByTestId('release-title')).toHaveTextContent(/^Test Album$/);
    expect(queryByText(/Special Edition/)).toBeNull();
  });

  it('updates version visibility when the preference changes', () => {
    const { getByTestId } = render(
      <AlbumCard album={{ ...album, version: 'Special Edition' }} />
    );
    expect(getByTestId('release-title')).toHaveTextContent(
      'Test Album Special Edition'
    );
    act(() => layoutPreferencesStore.getState().setShowAlbumVersion(false));
    expect(getByTestId('release-title')).toHaveTextContent(/^Test Album$/);
    act(() => layoutPreferencesStore.getState().setShowAlbumVersion(true));
    expect(getByTestId('release-title')).toHaveTextContent(
      'Test Album Special Edition'
    );
  });

  it('renders the original title when version is absent', () => {
    const { getByTestId } = render(<AlbumCard album={album} />);
    expect(getByTestId('release-title')).toHaveTextContent(/^Test Album$/);
  });

  it('ignores whitespace-only versions', () => {
    const { getByTestId } = render(
      <AlbumCard album={{ ...album, version: '   ' }} />
    );
    expect(getByTestId('release-title')).toHaveTextContent(/^Test Album$/);
  });

  it('trims surrounding whitespace from version', () => {
    const { getByTestId } = render(
      <AlbumCard album={{ ...album, version: '  Special Edition  ' }} />
    );
    expect(getByTestId('release-title')).toHaveTextContent(
      /^Test Album Special Edition$/
    );
  });

  it('renders no download badge when not cached', () => {
    const { queryByText } = render(<AlbumCard album={album} />);
    expect(queryByText(/DownloadedIcon/)).toBeNull();
  });

  it('renders primary DownloadedIcon when fully downloaded', () => {
    musicCacheStore.setState({
      cachedItems: {
        a1: {
          itemId: 'a1',
          type: 'album',
          name: 'Test Album',
          expectedSongCount: 10,
          songIds: Array.from({ length: 10 }, (_, i) => `s${i}`),
          lastSyncAt: 0,
          downloadedAt: 0,
        },
      },
    } as any);
    const { getByText } = render(<AlbumCard album={album} />);
    expect(getByText('DownloadedIcon:#1D9BF0')).toBeTruthy();
  });

  it('renders orange DownloadedIcon when partially downloaded', () => {
    musicCacheStore.setState({
      cachedItems: {
        a1: {
          itemId: 'a1',
          type: 'album',
          name: 'Test Album',
          expectedSongCount: 10,
          songIds: ['s1', 's2'],
          lastSyncAt: 0,
          downloadedAt: 0,
        },
      },
    } as any);
    const { getByText } = render(<AlbumCard album={album} />);
    expect(getByText('DownloadedIcon:#FF9500')).toBeTruthy();
  });
});
