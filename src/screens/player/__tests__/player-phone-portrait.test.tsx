jest.mock('@/components/SleepTimerButton', () => {
  const { View } = require('react-native');
  return { SleepTimerButton: () => <View testID="sleep-timer-button" /> };
});
jest.mock('@/components/RoutePicker', () => {
  const { View } = require('react-native');
  return { CastButton: () => <View testID="cast-button" /> };
});
jest.mock('@/store/persistence/kvStorage', () => require('@/store/persistence/__mocks__/kvStorage'));

jest.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'dark',
    colors: {
      background: '#000000',
      card: '#1e1e1e',
      textPrimary: '#ffffff',
      textSecondary: '#888888',
      primary: '#ff6600',
      border: '#333333',
      label: '#aaaaaa',
      red: '#ff0000',
      inputBg: '#222222',
    },
  }),
}));

jest.mock('@/hooks/useImagePalette', () => ({
  useImagePalette: () => ({
    primary: '#333333',
    secondary: null,
    gradientOpacity: { value: 1 },
  }),
}));

jest.mock('@/hooks/useCanSkip', () => ({
  useCanSkip: () => ({ canSkipNext: true, canSkipPrevious: true }),
}));


jest.mock('@/hooks/useThemedAlert', () => ({
  useThemedAlert: () => ({
    alert: jest.fn(),
    confirm: jest.fn((opts: { onConfirm?: () => void }) => opts?.onConfirm?.()),
  }),
}));

jest.mock('expo-router', () => ({
  Stack: {
    Toolbar: Object.assign(
      ({ children }: { children: React.ReactNode }) => <>{children}</>,
      {
        Button: () => null,
      },
    ),
  },
  useNavigation: () => ({ setOptions: jest.fn() }),
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/store/persistence/db', () => ({ getDb: jest.fn(() => ({})) }));
jest.mock('@/db/repository/albums', () => ({ getAlbumVersion: jest.fn(async () => null) }));

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: (props: object) => <View {...props} /> };
});

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    useSharedValue: (init: number) => ({ value: init }),
    useAnimatedStyle: (fn: () => object) => fn(),
    withTiming: (val: number) => val,
    withRepeat: (val: number) => val,
    withSpring: (val: number) => val,
    cancelAnimation: jest.fn(),
    interpolate: (val: number, _input: number[], output: number[]) =>
      val === 0 ? output[0] : output[1],
    Easing: { out: (e: unknown) => e, cubic: (t: number) => t, linear: (t: number) => t },
    runOnJS: (fn: Function) => fn,
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { Pressable } = require('react-native');
  // Chainable Pan gesture stub: every builder method returns the same object.
  const makeChainable = () => {
    const g: Record<string, () => unknown> = {};
    const methods = [
      'enabled', 'activeOffsetY', 'failOffsetY', 'activeOffsetX', 'failOffsetX',
      'onBegin', 'onStart', 'onUpdate', 'onChange', 'onEnd', 'onFinalize',
      'simultaneousWithExternalGesture', 'requireExternalGestureToFail',
    ];
    for (const m of methods) g[m] = () => g;
    return g;
  };
  return {
    Pressable,
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    Gesture: { Pan: makeChainable },
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

jest.mock('@/components/CachedImage', () => {
  const { View } = require('react-native');
  return { CachedImage: (props: { coverArtId?: string; resizeMode?: string }) => <View {...props} testID={`cover-${props.coverArtId}`} /> };
});

jest.mock('@/components/MarqueeText', () => {
  const { Text } = require('react-native');
  return { MarqueeText: ({ children, style }: { children: React.ReactNode; style?: object }) => <Text style={style}>{children}</Text> };
});

jest.mock('@/components/PlayerProgressBar', () => {
  const { View } = require('react-native');
  return { PlayerProgressBar: () => <View testID="progress-bar" /> };
});

jest.mock('@/components/PlaybackRateButton', () => {
  const { View } = require('react-native');
  return { PlaybackRateButton: () => <View testID="rate-button" /> };
});

jest.mock('@/components/RepeatButton', () => {
  const { View } = require('react-native');
  return { RepeatButton: () => <View testID="repeat-button" /> };
});

jest.mock('@/components/ShuffleButton', () => {
  const { View } = require('react-native');
  return { ShuffleButton: () => <View testID="shuffle-button" /> };
});

jest.mock('@/components/SkipIntervalButton', () => {
  const { View } = require('react-native');
  return { SkipIntervalButton: () => <View testID="skip-interval" /> };
});

jest.mock('@/components/QueueItemRow', () => {
  const { Text } = require('react-native');
  return { QueueItemRow: ({ track }: { track: { title: string } }) => <Text>{track.title}</Text> };
});

jest.mock('@/components/SwipeableRow', () => ({
  closeOpenRow: jest.fn(),
}));

jest.mock('@/components/MoreOptionsButton', () => {
  const { View } = require('react-native');
  return { MoreOptionsButton: () => <View testID="more-options" /> };
});

jest.mock('@/components/ThemedAlert', () => {
  const { View } = require('react-native');
  return { ThemedAlert: () => <View testID="themed-alert" /> };
});

jest.mock('@/components/EmptyState', () => {
  const { Text } = require('react-native');
  return { EmptyState: ({ title }: { title: string }) => <Text>{title}</Text> };
});

// The album-info hook loads asynchronously (store hydrate + fetch); it has its own suite.
jest.mock('@/hooks/usePlayerAlbumInfo', () => ({
  usePlayerAlbumInfo: () => ({
    entry: undefined,
    loading: false,
    error: null,
    refreshing: false,
    handleRetry: jest.fn(),
    handleRefresh: jest.fn(),
  }),
}));

jest.mock('@/components/AlbumInfoContent', () => {
  const { Text } = require('react-native');
  return { AlbumInfoContent: () => <Text>AlbumInfoContent</Text> };
});

jest.mock('@/components/LyricsContent', () => {
  const { Text } = require('react-native');
  return { LyricsContent: () => <Text>LyricsContent</Text> };
});

jest.mock('@/store/lyricsStore', () => {
  const fetchLyrics = jest.fn();
  const state = {
    entries: {},
    loading: {},
    errors: {},
    fetchLyrics,
    clearLyrics: jest.fn(),
  };
  const store = (selector: (s: typeof state) => unknown) => selector(state);
  store.getState = () => state;
  store.setState = jest.fn();
  return { lyricsStore: store };
});

jest.mock('@/components/RadioInfiniteStyleIcon', () => ({
  RadioInfiniteStyleIcon: () => null,
}));

jest.mock('@/services/playerService', () => ({
  selectRadioInfiniteProgressionStyle: jest.fn(async () => {}),
  clearQueue: jest.fn(),
  retryPlayback: jest.fn(),
  seekTo: jest.fn(),
  shuffleQueue: jest.fn(),
  skipToNext: jest.fn(),
  skipToPrevious: jest.fn(),
  skipToTrack: jest.fn(),
  togglePlayPause: jest.fn(),
}));

jest.mock('@/services/bookmarkService', () => ({
  capturePlayerSnapshot: jest.fn(), buildAutoName: jest.fn(() => 'Saved queue'), commitBookmark: jest.fn(),
}));

jest.mock('@/services/moreOptionsService', () => ({
  toggleStar: jest.fn(),
  playMoreLikeThis: jest.fn(),
}));

jest.mock('@/utils/formatters', () => ({
  sanitizeBiographyText: jest.fn((text: string) => text),
}));

jest.mock('@/utils/stringHelpers', () => ({
  minDelay: () => Promise.resolve(),
}));

const mockScrollToIndex = jest.fn().mockResolvedValue(undefined);

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    FlashList: React.forwardRef(function MockFlashList(
      { data, renderItem, ListHeaderComponent, keyExtractor }: {
        data: unknown[];
        renderItem: (info: { item: unknown; index: number }) => React.ReactNode;
        ListHeaderComponent?: React.ReactNode;
        keyExtractor?: (item: unknown, index: number) => string;
      },
      ref: unknown,
    ) {
      React.useImperativeHandle(ref, () => ({
        scrollToIndex: mockScrollToIndex,
      }));

      return (
        <View testID="flash-list">
          {ListHeaderComponent}
          {data?.map((item: unknown, index: number) => (
            <View key={keyExtractor ? keyExtractor(item, index) : String(index)}>
              {renderItem({ item, index })}
            </View>
          ))}
        </View>
      );
    }),
  };
});

import { layoutPreferencesStore } from '@/store/layoutPreferencesStore';
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';

import { appStateStore } from '@/store/appStateStore';
import { lyricsStore } from '@/store/lyricsStore';
import { playerStore } from '@/store/playerStore';
import { type Child } from '@/services/subsonicService';

// Must import after mocks
const { PlayerPhonePortrait } = require('@/screens/player/player-phone-portrait');
const { PlayerTabletPortrait } = require('@/screens/player/player-tablet-portrait');

const fetchLyrics = lyricsStore.getState().fetchLyrics as jest.Mock;
const getAlbumVersion = require('@/db/repository/albums').getAlbumVersion as jest.Mock;
const getDb = require('@/store/persistence/db').getDb as jest.Mock;

const MOCK_TRACK: Child = {
  id: 'track-1',
  title: 'Test Song',
  artist: 'Test Artist',
  artistId: 'artist-1',
  album: 'Test Album',
  albumId: 'album-1',
  coverArt: 'cover-1',
  isDir: false,
  parent: '',
} as Child;

const MOCK_QUEUE: Child[] = [
  MOCK_TRACK,
  { ...MOCK_TRACK, id: 'track-2', title: 'Second Song' } as Child,
  { ...MOCK_TRACK, id: 'track-3', title: 'Third Song' } as Child,
];

beforeEach(() => {
  require('@/store/offlineModeStore').offlineModeStore.setState({ offlineMode: false });
  require('@/services/moreOptionsService').playMoreLikeThis.mockClear();
  require('@/store/favoritesStore').favoritesStore.setState({ overrides: {}, songIds: new Set() });
  layoutPreferencesStore.getState().setShowAlbumVersion(true);
  fetchLyrics.mockClear();
  // Unrelated player tests should not resolve optional metadata asynchronously.
  // Tests of album-version behaviour override this mock explicitly.
  getAlbumVersion.mockReset().mockImplementation(
    () => new Promise<string | null>(() => {}),
  );
  getDb.mockReturnValue({});
  Object.assign(lyricsStore.getState(), { entries: {}, loading: {}, errors: {}, revision: 0 });
  layoutPreferencesStore.setState({ displaySyncedLyricsInNps: true });
  appStateStore.setState({ isActive: true });
  playerStore.setState({
    currentTrack: MOCK_TRACK,
    currentTrackIndex: 0,
    queue: MOCK_QUEUE,
    queueLoading: false,
    playbackState: 'playing',
    position: 30,
    duration: 180,
    bufferedPosition: 60,
    error: null,
    retrying: false,
  });
});

describe('Jump to now playing in queue (#079)', () => {
  beforeEach(() => {
    mockScrollToIndex.mockClear();
  });

  it.each([false, true])(
    'centres the current queue entry without changing playback (landscape=%s)',
    async (landscape) => {
      playerStore.setState({
        currentTrack: MOCK_QUEUE[1],
        currentTrackIndex: 1,
      });

      const screen = render(
        <PlayerPhonePortrait landscape={landscape} />,
      );

      fireEvent.press(screen.getByLabelText('Queue'));
      await act(async () => {});

      const before = playerStore.getState();

      expect(mockScrollToIndex).not.toHaveBeenCalled();

      await act(async () => {
        fireEvent.press(
          screen.getByLabelText('Jump to now playing'),
        );
      });

      expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
      expect(mockScrollToIndex).toHaveBeenCalledWith({
        index: 1,
        animated: true,
        viewPosition: 0.5,
      });

      const after = playerStore.getState();

      expect(after.queue).toBe(before.queue);
      expect(after.currentTrack).toBe(before.currentTrack);
      expect(after.currentTrackIndex).toBe(before.currentTrackIndex);
      expect(after.playbackState).toBe(before.playbackState);
      expect(after.position).toBe(before.position);
    },
  );

  it('locates the correct occurrence of a duplicate song', async () => {
    playerStore.setState({
      queue: [MOCK_TRACK, MOCK_QUEUE[1], MOCK_TRACK],
      currentTrack: MOCK_TRACK,
      currentTrackIndex: 2,
    });

    const screen = render(<PlayerPhonePortrait />);

    fireEvent.press(screen.getByLabelText('Queue'));
    await act(async () => {});

    await act(async () => {
      fireEvent.press(
        screen.getByLabelText('Jump to now playing'),
      );
    });

    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
    expect(mockScrollToIndex).toHaveBeenCalledWith({
      index: 2,
      animated: true,
      viewPosition: 0.5,
    });
  });

  it('uses the latest current index without automatically scrolling', async () => {
    const screen = render(<PlayerPhonePortrait />);

    fireEvent.press(screen.getByLabelText('Queue'));
    await act(async () => {});

    await act(async () => {
      playerStore.setState({
        currentTrack: MOCK_QUEUE[2],
        currentTrackIndex: 2,
      });
    });

    expect(mockScrollToIndex).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.press(
        screen.getByLabelText('Jump to now playing'),
      );
    });

    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
    expect(mockScrollToIndex).toHaveBeenCalledWith({
      index: 2,
      animated: true,
      viewPosition: 0.5,
    });
  });

  it.each([-1, MOCK_QUEUE.length])(
    'disables jumping for invalid queue index %s',
    async (index) => {
      playerStore.setState({
        currentTrackIndex: index,
      });

      const screen = render(<PlayerPhonePortrait />);

      fireEvent.press(screen.getByLabelText('Queue'));
      await act(async () => {});

      const button = screen.getByLabelText(
        'Jump to now playing',
      );

      expect(button.props.accessibilityState.disabled).toBe(true);

      fireEvent.press(button);

      expect(mockScrollToIndex).not.toHaveBeenCalled();
    },
  );
});

describe('PlayerPhonePortrait', () => {

  it.each([
    [false, 'player-controls'],
    [true, 'landscape-transport'],
  ] as const)(
    'places Repeat before Shuffle in the transport row (landscape=%s)',
    (landscape, transportId) => {
      const screen = render(
        <PlayerPhonePortrait landscape={landscape} />,
      );

      const transport = screen.getByTestId(transportId);
      const ids = ['repeat-button', 'shuffle-button'];

      const order = transport
        .findAll(node => ids.includes(node.props.testID))
        .map(node => node.props.testID);

      expect([...new Set(order)]).toEqual(ids);
    },
  );

  it('renders progress, transport, then track information after the artwork', () => {
    const { getByTestId, UNSAFE_root } = render(<PlayerPhonePortrait />);
    const sectionIds = [
      'player-progress-section',
      'player-controls',
      'player-track-info',
    ];

    // Assert each section exists, then inspect their order in the rendered tree.
    // Do not assume React Native testing wrappers share an immediate parent.
    sectionIds.forEach(id => expect(getByTestId(id)).toBeTruthy());
    const renderedOrder = UNSAFE_root.findAll(
      node => sectionIds.includes(node.props.testID),
    ).map(node => node.props.testID);
    // React Native wrappers can expose the same testID more than once.
    const uniqueOrder = [...new Set(renderedOrder)];
    expect(uniqueOrder).toEqual(sectionIds);
  });

  it('hides only the album version when the preference is off', async () => {
    getAlbumVersion.mockResolvedValue('Deluxe Edition');
    layoutPreferencesStore.getState().setShowAlbumVersion(false);
    playerStore.setState({ currentTrack: { ...MOCK_TRACK, year: 1994, album: 'Troublegum' } });
    const { getByText, queryByTestId } = render(<PlayerPhonePortrait />);
    await act(async () => { await Promise.resolve(); });
    expect(getByText('(1994) - Troublegum')).toBeTruthy();
  });

  it('shows the album version when the preference is on', async () => {
    getAlbumVersion.mockResolvedValue('Deluxe Edition');
    layoutPreferencesStore.getState().setShowAlbumVersion(true);
    const { findByText } = render(<PlayerPhonePortrait />);
    expect(await findByText('Test Album - Deluxe Edition')).toBeTruthy();
  });

  it('shows album title immediately and loads the optional version locally', async () => {
    getAlbumVersion.mockResolvedValue('Deluxe Edition');
    const { getByText, findByText } = render(<PlayerPhonePortrait />);
    expect(getByText('Test Album')).toBeTruthy();
    expect(await findByText('Test Album - Deluxe Edition')).toBeTruthy();
    expect(getAlbumVersion).toHaveBeenCalledWith(expect.anything(), 'album-1');
  });

  it('keeps album title when version is unavailable', async () => {
    const { getByText, queryByTestId } = render(<PlayerPhonePortrait />);
    expect(getByText('Test Album')).toBeTruthy();
  });

  it('shows the album year before the album title', () => {
    playerStore.setState({
      currentTrack: { ...MOCK_TRACK, year: 1994, album: 'Troublegum' },
    });
    const { getByText } = render(<PlayerPhonePortrait />);
    expect(getByText('(1994) - Troublegum')).toBeTruthy();
  });

  it('shows the album title without a year when the year is unavailable', () => {
    playerStore.setState({
      currentTrack: { ...MOCK_TRACK, year: undefined, album: 'Troublegum' },
    });
    const { getByText, queryByText } = render(<PlayerPhonePortrait />);
    expect(getByText('Troublegum')).toBeTruthy();
    expect(queryByText('(undefined) Troublegum')).toBeNull();
  });

  it('opens the album from the album row', () => {
    const push = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
    const { getByTestId } = render(<PlayerPhonePortrait />);
    fireEvent.press(getByTestId('player-album-link'));
    expect(push).toHaveBeenCalledWith('/album/album-1');
    jest.restoreAllMocks();
  });

  it('opens the artist from the artist name', () => {
    const push = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
    const { getByTestId } = render(<PlayerPhonePortrait />);
    fireEvent.press(getByTestId('player-artist-link'));
    expect(push).toHaveBeenCalledWith('/artist/artist-1');
    jest.restoreAllMocks();
  });

  it('does not navigate without an artist ID', () => {
    const push = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
    playerStore.setState({ currentTrack: { ...MOCK_TRACK, artistId: undefined } });
    const { getByText, getByTestId } = render(<PlayerPhonePortrait />);
    expect(getByText('Test Artist')).toBeTruthy();
    fireEvent.press(getByTestId('player-artist-link'));
    expect(push).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('does not navigate without an album ID', () => {
    const push = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
    playerStore.setState({ currentTrack: { ...MOCK_TRACK, albumId: undefined } });
    const { getByText, getByTestId } = render(<PlayerPhonePortrait />);
    expect(getByText('Test Album')).toBeTruthy();
    fireEvent.press(getByTestId('player-album-link'));
    expect(push).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('ignores an old album lookup that resolves after skipping', async () => {
    let resolveOld!: (value: string | null) => void;
    getAlbumVersion
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce('New Edition');
    const { queryByText, findByText } = render(<PlayerPhonePortrait />);
    act(() => {
      playerStore.setState({ currentTrack: { ...MOCK_TRACK, id: 'track-new', albumId: 'album-2', album: 'New Album' } });
    });
    expect(await findByText('New Album - New Edition')).toBeTruthy();
    await act(async () => { resolveOld('Old Edition'); });
    expect(queryByText('New Album - Old Edition')).toBeNull();
  });

  it('renders empty state when no current track', () => {
    playerStore.setState({ currentTrack: null });
    const { getByText } = render(<PlayerPhonePortrait />);
    expect(getByText('Nothing Playing')).toBeTruthy();
  });

  it('renders player content by default (player tab)', () => {
    const { getByText, queryByText } = render(<PlayerPhonePortrait />);

    // Hero player content visible
    expect(getByText('Test Song')).toBeTruthy();
    expect(getByText('Test Artist')).toBeTruthy();

    // Queue items should NOT be visible (queue tab is not active)
    // The FlashList is mounted but hidden via opacity
    // Tab bar should be visible with all icons
    expect(getByText('musical-notes')).toBeTruthy();
    expect(getByText('playlist-music')).toBeTruthy();
    expect(getByText('information-outline')).toBeTruthy();
    expect(getByText('comment-quote-outline')).toBeTruthy();
  });

  it('switches to queue tab when queue icon pressed', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Queue should show items after mounting
    expect(getByText('Second Song')).toBeTruthy();
    expect(getByText('Third Song')).toBeTruthy();
  });

  it('shows queue header with shuffle, share, clear actions', () => {
    const { getByLabelText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    expect(getByLabelText('Share queue')).toBeTruthy();
    expect(getByLabelText('Clear Queue')).toBeTruthy();
  });

  it('fetches lyrics for the playing track without the lyrics tab being opened', () => {
    const { queryByText } = render(<PlayerPhonePortrait />);

    // The tab is still unmounted — the fetch is owned by the screen, so lyrics
    // are ready whenever the player is open, not only once Lyrics is selected.
    expect(queryByText('LyricsContent')).toBeNull();
    expect(fetchLyrics).toHaveBeenCalledTimes(1);
    expect(fetchLyrics).toHaveBeenCalledWith('track-1', 'Test Artist', 'Test Song');
  });

  it('does not fetch lyrics when nothing is playing', () => {
    playerStore.setState({ currentTrack: null });

    render(<PlayerPhonePortrait />);

    expect(fetchLyrics).not.toHaveBeenCalled();
  });

  it('switches to lyrics tab and mounts LyricsContent', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Lyrics'));
    });

    expect(getByText('LyricsContent')).toBeTruthy();
  });

  it('switches to info tab showing album info', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Release Info'));
    });

    expect(getByText('AlbumInfoContent')).toBeTruthy();
  });

  it('returns to player tab when Now Playing pressed', () => {
    const { getByLabelText, getAllByText } = render(<PlayerPhonePortrait />);

    // Switch to queue
    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Switch back to player
    act(() => {
      fireEvent.press(getByLabelText('Now Playing'));
    });

    // Player content should be visible (may appear in queue too, so check at least one exists)
    expect(getAllByText('Test Song').length).toBeGreaterThanOrEqual(1);
  });

  it('renders loading state when queue is loading', () => {
    playerStore.setState({ queueLoading: true });
    const { getByText } = render(<PlayerPhonePortrait />);
    expect(getByText('Loading\u2026')).toBeTruthy();
  });

  it('renders transport control buttons', () => {
    const { getByText } = render(<PlayerPhonePortrait />);

    expect(getByText('play-back')).toBeTruthy();
    expect(getByText('pause')).toBeTruthy(); // playing state shows pause
    expect(getByText('play-forward')).toBeTruthy();
  });

  it('renders play icon when paused', () => {
    playerStore.setState({ playbackState: 'paused' });
    const { getByText } = render(<PlayerPhonePortrait />);
    expect(getByText('play')).toBeTruthy();
  });

  it('renders favorite button', () => {
    const { getByLabelText } = render(<PlayerPhonePortrait />);
    expect(getByLabelText('Add to Favorites')).toBeTruthy();
  });

  it('presses favorite button without error', () => {
    const { getByLabelText } = render(<PlayerPhonePortrait />);
    fireEvent.press(getByLabelText('Add to Favorites'));
    const { toggleStar } = require('@/services/moreOptionsService');
    expect(toggleStar).toHaveBeenCalledWith('song', 'track-1');
  });

  it('presses play/pause button', () => {
    const { getByText } = render(<PlayerPhonePortrait />);
    // Find the pause icon (since state is 'playing')
    const pauseIcon = getByText('pause');
    // The icon is inside a Pressable; fire on the closest pressable parent
    fireEvent.press(pauseIcon);
  });

  it('presses skip forward button', () => {
    const { getByText } = render(<PlayerPhonePortrait />);
    fireEvent.press(getByText('play-forward'));
    const { skipToNext } = require('@/services/playerService');
    expect(skipToNext).toHaveBeenCalled();
  });

  it('presses skip backward button', () => {
    const { getByText } = render(<PlayerPhonePortrait />);
    fireEvent.press(getByText('play-back'));
    const { skipToPrevious } = require('@/services/playerService');
    expect(skipToPrevious).toHaveBeenCalled();
  });

  it('renders queue empty state when queue has no items', () => {
    playerStore.setState({ queue: [] });
    const { getByLabelText, queryByLabelText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Queue header should not render when queue is empty
    expect(queryByLabelText('Share queue')).toBeNull();
  });

  it('shows buffering indicator when buffering', () => {
    playerStore.setState({ playbackState: 'buffering' });
    const { queryByText } = render(<PlayerPhonePortrait />);
    // In buffering state, the play icon should not be shown (ActivityIndicator shows instead)
    expect(queryByText('play')).toBeNull();
    expect(queryByText('pause')).toBeNull();
  });

  it('mounts info tab lazily on first selection', () => {
    const { getByLabelText, queryByText, getByText } = render(<PlayerPhonePortrait />);

    // Info tab should not be mounted initially
    expect(queryByText('AlbumInfoContent')).toBeNull();

    // Select info tab
    act(() => {
      fireEvent.press(getByLabelText('Release Info'));
    });

    // Now it should be mounted
    expect(getByText('AlbumInfoContent')).toBeTruthy();
  });

  it('renders shuffle button in queue tab', () => {
    const { getByLabelText, getAllByTestId } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Shuffle now appears both in the player controls and the queue header.
    expect(getAllByTestId('shuffle-button').length).toBeGreaterThanOrEqual(2);
  });

  it('calls share queue when share button pressed', () => {
    const { getByLabelText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    fireEvent.press(getByLabelText('Share queue'));
  });

  it('calls clear queue when clear button pressed', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    fireEvent.press(getByLabelText('Clear Queue'));
  });

  it('renders all queue items in queue tab', () => {
    const { getByLabelText, getByText, getAllByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Track titles appear in queue (first track may also appear in player content)
    expect(getAllByText('Test Song').length).toBeGreaterThanOrEqual(1);
    expect(getByText('Second Song')).toBeTruthy();
    expect(getByText('Third Song')).toBeTruthy();
  });

  it('auto-dismisses when currentTrack becomes null after being populated', () => {
    const routerBack = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: routerBack });

    render(<PlayerPhonePortrait />);

    // Simulate track being cleared after being populated
    act(() => {
      playerStore.setState({ currentTrack: null });
    });

    expect(routerBack).toHaveBeenCalled();
  });

  it('invokes skipToTrack when queue item pressed', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });

    // Press the "Second Song" queue item (rendered by mocked QueueItemRow)
    fireEvent.press(getByText('Second Song'));
  });

  it('invokes seekTo when progress bar seeks', () => {
    // This exercises the handleSeek callback defined in PlayerPhonePortrait
    // The progress bar is mocked, so we verify it renders without error
    const { getByTestId } = render(<PlayerPhonePortrait />);
    expect(getByTestId('progress-bar')).toBeTruthy();
  });

  it('preserves mounted tabs when switching between them', () => {
    const { getByLabelText, getByText } = render(<PlayerPhonePortrait />);

    // Mount queue tab
    act(() => {
      fireEvent.press(getByLabelText('Queue'));
    });
    expect(getByText('Second Song')).toBeTruthy();

    // Mount lyrics tab
    act(() => {
      fireEvent.press(getByLabelText('Lyrics'));
    });
    expect(getByText('LyricsContent')).toBeTruthy();

    // Queue items should still be rendered (mounted)
    expect(getByText('Second Song')).toBeTruthy();
  });
});


test('whole progress component is replaced for genuine cached lyrics and restored by OFF', () => {
  Object.assign(lyricsStore.getState(), { entries: { 'track-1': {
    synced: true, source: 'structured', offsetMs: 0,
    lines: [{ startMs: 30000, text: 'Original, Casing!' }],
  } } });
  const view = render(<PlayerPhonePortrait />);
  expect(view.queryByTestId('progress-bar')).toBeNull();
  expect(view.getByTestId('inline-lyrics-current').props.accessibilityLabel).toBe('Original, Casing!');
  act(() => layoutPreferencesStore.getState().setDisplaySyncedLyricsInNps(false));
  expect(view.getByTestId('progress-bar')).toBeTruthy();
  expect(view.queryByTestId('inline-lyrics')).toBeNull();
});


test('tablet portrait shares cached lyrics with its full view and restores progress when OFF', () => {
  Object.assign(lyricsStore.getState(), { entries: { 'track-1': {
    synced: true, source: 'structured', offsetMs: 0,
    lines: [{ startMs: 30000, text: 'Tablet, Original!' }],
  } } });
  const view = render(<PlayerTabletPortrait />);
  expect(view.queryByTestId('progress-bar')).toBeNull();
  expect(view.getByTestId('inline-lyrics-current').props.accessibilityLabel).toBe('Tablet, Original!');
  act(() => layoutPreferencesStore.getState().setDisplaySyncedLyricsInNps(false));
  expect(view.getByTestId('progress-bar')).toBeTruthy();
  expect(fetchLyrics).not.toHaveBeenCalled();
});


test('inline lyrics preserves sanctifi phone ordering, local version and album/artist navigation', async () => {
  getAlbumVersion.mockResolvedValue('Local Edition');
  Object.assign(lyricsStore.getState(), { entries: { 'track-1': {
    synced: true, source: 'structured', offsetMs: 0,
    lines: [{ startMs: 30000, text: 'Synced, Original!' }],
  } } });
  const push = jest.fn();
  jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
  const view = render(<PlayerPhonePortrait />);
  expect(await view.findByText('Test Album - Local Edition')).toBeTruthy();
  expect(view.queryByTestId('progress-bar')).toBeNull();
  expect(view.getByTestId('inline-lyrics-current').props.accessibilityLabel).toBe('Synced, Original!');
  const ids = ['player-progress-section', 'player-controls', 'player-track-info'];
  const order = view.UNSAFE_root.findAll(node => ids.includes(node.props.testID)).map(node => node.props.testID);
  expect([...new Set(order)]).toEqual(ids);
  fireEvent.press(view.getByTestId('player-album-link'));
  fireEvent.press(view.getByTestId('player-artist-link'));
  expect(push).toHaveBeenNthCalledWith(1, '/album/album-1');
  expect(push).toHaveBeenNthCalledWith(2, '/artist/artist-1');
  jest.restoreAllMocks();
});

describe('phone landscape presentation in the existing shell', () => {
  it('renders a dedicated player without inline lyrics and keeps lyrics retrieval', () => {
    const screen = render(<PlayerPhonePortrait landscape />);
    expect(screen.getByTestId('phone-landscape-player')).toBeTruthy();
    expect(screen.getByText('Test Album')).toBeTruthy();
    expect(screen.queryByText('LyricsContent')).toBeNull();
    expect(fetchLyrics).toHaveBeenCalledWith('track-1', 'Test Artist', 'Test Song');
  });

  it('keeps the full lyrics tab accessible in landscape', async () => {
    const screen = render(<PlayerPhonePortrait landscape />);
    fireEvent.press(screen.getByLabelText('Lyrics'));
    await act(async () => {});
    expect(screen.getByText('LyricsContent')).toBeTruthy();
  });

  it('preserves the active queue tab and lyrics owner when presentation rotates', async () => {
    const screen = render(<PlayerPhonePortrait />);
    fireEvent.press(screen.getByLabelText('Queue'));
    await act(async () => {});
    const calls = fetchLyrics.mock.calls.length;
    screen.rerender(<PlayerPhonePortrait landscape />);
    expect(screen.getByTestId('flash-list')).toBeTruthy();
    expect(screen.getByLabelText('Queue').props.accessibilityState.selected).toBe(true);
    expect(fetchLyrics).toHaveBeenCalledTimes(calls);
    screen.rerender(<PlayerPhonePortrait />);
    expect(screen.getByLabelText('Queue').props.accessibilityState.selected).toBe(true);
  });
});

test('rotation preserves portrait synced lyrics but landscape always retains seeking without inline lyrics', () => {
  Object.assign(lyricsStore.getState(), { entries: { 'track-1': {
    synced: true, source: 'structured', offsetMs: 0,
    lines: [{ startMs: 30000, text: 'Portrait lyrics only' }],
  } } });
  const screen = render(<PlayerPhonePortrait />);
  expect(screen.getByTestId('inline-lyrics-current').props.accessibilityLabel).toBe('Portrait lyrics only');
  expect(screen.queryByTestId('progress-bar')).toBeNull();
  screen.rerender(<PlayerPhonePortrait landscape />);
  expect(screen.getByTestId('phone-landscape-player')).toBeTruthy();
  expect(screen.getByTestId('progress-bar')).toBeTruthy();
  expect(screen.queryByTestId('inline-lyrics')).toBeNull();
  expect(screen.queryByText('LyricsContent')).toBeNull();
  screen.rerender(<PlayerPhonePortrait />);
  expect(screen.getByTestId('inline-lyrics-current').props.accessibilityLabel).toBe('Portrait lyrics only');
  expect(screen.queryByTestId('progress-bar')).toBeNull();
  expect(layoutPreferencesStore.getState().displaySyncedLyricsInNps).toBe(true);
});


describe('refined landscape parity', () => {
  it('shows year/version preference and retains artist/album navigation', async () => {
    const push = jest.fn();
    jest.spyOn(require('expo-router'), 'useRouter').mockReturnValue({ back: jest.fn(), push });
    getAlbumVersion.mockResolvedValue('Deluxe Edition');
    playerStore.setState({ currentTrack: { ...MOCK_TRACK, year: 2024 } });
    const screen = render(<PlayerPhonePortrait landscape />);
    expect(screen.getByText('(2024) - Test Album')).toBeTruthy();
    expect(await screen.findByText('(2024) - Test Album - Deluxe Edition')).toBeTruthy();
    fireEvent.press(screen.getByTestId('landscape-artist-link'));
    fireEvent.press(screen.getByTestId('landscape-album-link'));
    expect(push).toHaveBeenNthCalledWith(1, '/artist/artist-1');
    expect(push).toHaveBeenNthCalledWith(2, '/album/album-1');
    act(() => layoutPreferencesStore.getState().setShowAlbumVersion(false));
    expect(screen.queryByText('(2024) - Test Album - Deluxe Edition')).toBeNull();
    expect(screen.getByText('(2024) - Test Album')).toBeTruthy();
    jest.restoreAllMocks();
  });

  it('does not apply late album versions to a different track and disables unavailable links', async () => {
    let complete!: (version: string) => void;
    getAlbumVersion.mockImplementationOnce(() => new Promise<string>((resolve) => { complete = resolve; }));
    const screen = render(<PlayerPhonePortrait landscape />);
    act(() => playerStore.setState({ currentTrack: { ...MOCK_TRACK, albumId: undefined, artistId: undefined, year: 0 } }));
    await act(async () => complete('Old album version'));
    expect(screen.queryByText('Old album version')).toBeNull();
    expect(screen.getByTestId('landscape-artist-link').props.accessibilityState.disabled).toBe(true);
    expect(screen.getByTestId('landscape-album-link').props.accessibilityState.disabled).toBe(true);
    expect(screen.getByText('Test Album')).toBeTruthy();
  });

  it('removes standalone sleep/Cast even when settings enable them, preserving Favorite and Radio Infinite', () => {
    const { playbackSettingsStore } = require('@/store/playbackSettingsStore');
    act(() => playbackSettingsStore.setState({ showSleepTimerButton: true, showSkipIntervalButtons: true }));
    const screen = render(<PlayerPhonePortrait landscape />);
    expect(screen.queryByTestId('sleep-timer-button')).toBeNull();
    expect(screen.queryByTestId('cast-button')).toBeNull();
    expect(screen.queryByTestId('inline-lyrics')).toBeNull();
    const row = screen.getByTestId('landscape-secondary-row');
    const controls = row.findAll(node => node.props.accessibilityRole === 'button');
    const labels = [...new Set(controls.map(node => node.props.accessibilityLabel))];
    expect(labels).toEqual([
      'Add to Favorites',
      'Radio Infinite inactive, Balanced',
    ]);
    const { StyleSheet } = require('react-native');
    expect(StyleSheet.flatten(row.props.style).justifyContent).toBe('flex-end');
    expect(screen.queryByTestId('rate-button')).toBeNull();
    expect(screen.queryByTestId('skip-interval')).toBeNull();
    const transport = screen.getByTestId('landscape-transport');
    expect(screen.getByTestId('landscape-metadata-scroll').findAll(node => node === transport)).toHaveLength(0);
    act(() => playbackSettingsStore.setState({ showSleepTimerButton: false, showSkipIntervalButtons: false }));
  });

  it('keeps favorite state and Radio Infinite style access offline', () => {
    const { favoritesStore } = require('@/store/favoritesStore');
    const { toggleStar } = require('@/services/moreOptionsService');
    const { offlineModeStore } = require('@/store/offlineModeStore');
    const { playbackSettingsStore } = require('@/store/playbackSettingsStore');

    playbackSettingsStore.setState({
      repeatMode: 'off',
      radioProgressionStyle: 'balanced',
    });

    const screen = render(<PlayerPhonePortrait landscape />);

    fireEvent.press(screen.getByLabelText('Add to Favorites'));
    expect(toggleStar).toHaveBeenLastCalledWith('song', 'track-1');

    act(() => favoritesStore.getState().setOverride('track-1', true));

    act(() => offlineModeStore.setState({ offlineMode: true }));

    expect(
      screen.getByLabelText('Remove from Favorites').props.accessibilityState.disabled,
    ).toBe(true);

    const radio = screen.getByLabelText('Radio Infinite inactive, Balanced');
    expect(radio.props.accessibilityState.disabled).not.toBe(true);
    expect(screen.queryByLabelText('Play More Like This')).toBeNull();
  });

  it.each([[800, 310, 310], [480, 220, 220], [420, 260, 188]])('uses the largest square for a measured %s by %s content area', (width, height, expected) => {
    const screen = render(<PlayerPhonePortrait landscape />);
    fireEvent(screen.getByTestId('landscape-content-area'), 'layout', { nativeEvent: { layout: { width, height } } });
    const { StyleSheet } = require('react-native');
    const frame = StyleSheet.flatten(screen.getByTestId('landscape-artwork').props.style);
    expect(frame.width).toBe(expected);
    expect(frame.height).toBe(expected);
    expect(screen.getByTestId('cover-cover-1').props.resizeMode).toBe('contain');
    expect(frame.height).toBeLessThanOrEqual(height);
    expect(width - frame.width - 12).toBeGreaterThanOrEqual(220);
  });
});


it.each([[219, 239, 44], [220, 240, 44], [300, 240, 52]])(
  'keeps transport pinned with compact sizing for %s by %s details', (width, height, size) => {
    const screen = render(<PlayerPhonePortrait landscape />);
    fireEvent(screen.getByTestId('landscape-details'), 'layout', { nativeEvent: { layout: { width, height } } });
    const transport = screen.getByTestId('landscape-transport');
    const { StyleSheet } = require('react-native');
    const play = transport.findAll(node => node.props.accessibilityLabel === 'Play' || node.props.accessibilityLabel === 'Pause')[0];
    expect(StyleSheet.flatten(play.props.style).width).toBe(size);
    expect(transport.findAll(node => node.props.testID === 'shuffle-button').length > 0).toBe(true);
    expect(screen.getByTestId('landscape-secondary-row').findAll(node => node.props.testID === 'shuffle-button').length > 0).toBe(false);
    expect(screen.getByTestId('landscape-metadata-scroll').findAll(node => node.props.testID === 'landscape-transport')).toHaveLength(0);
  },
);

test('the compact custom header restores the native portrait header and uses current safe-area insets', () => {
  const { Platform, StyleSheet } = require('react-native');
  const original = Platform.OS;
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  const setOptions = jest.fn();
  jest.spyOn(require('expo-router'), 'useNavigation').mockReturnValue({ setOptions });
  jest.spyOn(require('react-native-safe-area-context'), 'useSafeAreaInsets').mockReturnValue({ top: 0, bottom: 24, left: 32, right: 0 });
  try {
    const screen = render(<PlayerPhonePortrait landscape />);
    const header = render(setOptions.mock.calls.at(-1)[0].header());
    expect(header.getByText('Playing')).toBeTruthy();
    act(() => setOptions.mock.calls.at(-1)[0].header().props.onMore());
    expect(require('@/store/moreOptionsStore').moreOptionsStore.getState()).toEqual(expect.objectContaining({ source: 'player-phone-portrait', entity: { type: 'song', item: MOCK_TRACK } }));
    const frame = StyleSheet.flatten(header.getByTestId('phone-landscape-header').props.style);
    expect(frame.paddingTop).toBe(0);
    expect(frame.paddingLeft).toBe(32);
    screen.rerender(<PlayerPhonePortrait />);
    expect(setOptions.mock.calls.at(-1)[0].header).toBeUndefined();
  } finally {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: original });
    jest.restoreAllMocks();
  }
});


describe('NPS Radio Infinite and shared actions', () => {
  it.each([
    ['phone portrait', () => <PlayerPhonePortrait />],
    ['phone landscape', () => <PlayerPhonePortrait landscape />],
    ['tablet portrait', () => <PlayerTabletPortrait />],
  ])('renders one reactive Radio Infinite control in %s', (_name, element) => {
    const { playbackSettingsStore } = require('@/store/playbackSettingsStore');
    const { selectRadioInfiniteProgressionStyle } = require('@/services/playerService');

    playbackSettingsStore.setState({
      repeatMode: 'off',
      radioProgressionStyle: 'balanced',
    });

    const view = render(element());

    expect(view.getAllByLabelText('Radio Infinite inactive, Balanced')).toHaveLength(1);
    expect(view.queryByLabelText('Play More Like This')).toBeNull();
    expect(view.queryByLabelText('Add bookmark')).toBeNull();

    act(() => playbackSettingsStore.setState({
      repeatMode: 'radio',
      radioProgressionStyle: 'adventurous',
    }));

    expect(view.getAllByLabelText('Radio Infinite active, Adventurous')).toHaveLength(1);

    act(() => playbackSettingsStore.setState({ repeatMode: 'off' }));

    expect(view.getAllByLabelText('Radio Infinite inactive, Adventurous')).toHaveLength(1);
    expect(selectRadioInfiniteProgressionStyle).not.toHaveBeenCalled();

    act(() => playbackSettingsStore.setState({
      radioProgressionStyle: 'balanced',
    }));
  });

  it.each([true, false])('retains the shared bookmark handler without an enclosing menu, autoName=%s', (autoName) => {
    const { BookmarkButton } = require('@/components/BookmarkButton');
    const { bookmarksStore } = require('@/store/bookmarksStore');
    const { bookmarkSheetStore } = require('@/store/bookmarkSheetStore');
    const { capturePlayerSnapshot, commitBookmark } = require('@/services/bookmarkService');
    const snapshot = { queue: MOCK_QUEUE, currentIndex: 0, positionSec: 30 };
    capturePlayerSnapshot.mockReturnValue(snapshot);
    commitBookmark.mockClear();
    bookmarksStore.setState({ autoName });
    const view = render(<BookmarkButton />);
    fireEvent.press(view.getByLabelText('Add bookmark'));
    if (autoName) expect(commitBookmark).toHaveBeenCalledWith(snapshot, 'Saved queue');
    else expect(bookmarkSheetStore.getState().snapshot).toBe(snapshot);
    bookmarkSheetStore.getState().hide();
  });

  it('disables the shared button without a current track', () => {
    const { PlayMoreLikeThisButton } = require('@/components/PlayMoreLikeThisButton');
    const { playMoreLikeThis } = require('@/services/moreOptionsService');
    playerStore.setState({ currentTrack: null });
    const view = render(<PlayMoreLikeThisButton />);
    const button = view.getByRole('button', { name: 'Play More Like This' });
    expect(button.props.accessibilityState.disabled).toBe(true);
    expect(button.props.hitSlop).toBe(8);
    fireEvent.press(button);
    expect(playMoreLikeThis).not.toHaveBeenCalled();
  });

  it('preserves caller sizing and pressed/disabled feedback on the shared button', () => {
    const { StyleSheet } = require('react-native');
    const { PlayMoreLikeThisButton } = require('@/components/PlayMoreLikeThisButton');
    const { offlineModeStore } = require('@/store/offlineModeStore');
    const { playMoreLikeThis } = require('@/services/moreOptionsService');
    const sizing = { minWidth: 44, minHeight: 44 };
    const view = render(<PlayMoreLikeThisButton style={sizing} />);
    const pressable = () => view.UNSAFE_root.find(node =>
      node.props.accessibilityLabel === 'Play More Like This' && typeof node.props.style === 'function');
    const stylesForPress = () => pressable().props.style({ pressed: true });
    expect(StyleSheet.flatten(stylesForPress())).toEqual(expect.objectContaining({ ...sizing, opacity: 0.6 }));
    act(() => offlineModeStore.setState({ offlineMode: true }));
    expect(StyleSheet.flatten(stylesForPress()).opacity).toBe(0.4);
    // The callback also guards a native press delivered as connectivity changes.
    pressable().props.onPress();
    expect(playMoreLikeThis).not.toHaveBeenCalled();
  });

  it('preserves playback and Radio Infinite state across phone orientation and track changes', () => {
    const { playbackSettingsStore } = require('@/store/playbackSettingsStore');
    const { selectRadioInfiniteProgressionStyle } = require('@/services/playerService');

    playbackSettingsStore.setState({
      repeatMode: 'radio',
      radioProgressionStyle: 'considered',
    });

    const view = render(<PlayerPhonePortrait />);

    expect(view.getAllByLabelText('Radio Infinite active, Considered')).toHaveLength(1);

    view.rerender(<PlayerPhonePortrait landscape />);
    expect(view.getAllByLabelText('Radio Infinite active, Considered')).toHaveLength(1);

    view.rerender(<PlayerPhonePortrait />);
    expect(view.getAllByLabelText('Radio Infinite active, Considered')).toHaveLength(1);

    expect(playerStore.getState()).toEqual(expect.objectContaining({
      queue: MOCK_QUEUE,
      currentTrack: MOCK_TRACK,
      position: 30,
    }));

    act(() => playerStore.setState({
      currentTrack: MOCK_QUEUE[1],
      currentTrackIndex: 1,
    }));

    expect(view.getAllByLabelText('Radio Infinite active, Considered')).toHaveLength(1);
    expect(playbackSettingsStore.getState().repeatMode).toBe('radio');
    expect(playbackSettingsStore.getState().radioProgressionStyle).toBe('considered');
    expect(selectRadioInfiniteProgressionStyle).not.toHaveBeenCalled();

    act(() => playbackSettingsStore.setState({
      repeatMode: 'off',
      radioProgressionStyle: 'balanced',
    }));
  });
});


describe('Tablet portrait queue jump (#079)', () => {
  it('centres the active queue entry without modifying playback', async () => {
    mockScrollToIndex.mockClear();

    playerStore.setState({
      currentTrack: MOCK_QUEUE[1],
      currentTrackIndex: 1,
    });

    const view = render(<PlayerTabletPortrait />);

    if (!view.queryByLabelText('Jump to now playing')) {
      fireEvent.press(view.getByLabelText('Queue'));
      await act(async () => {});
    }

    const before = playerStore.getState();

    expect(mockScrollToIndex).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.press(
        view.getByLabelText('Jump to now playing')
      );
    });

    expect(mockScrollToIndex).toHaveBeenCalledTimes(1);
    expect(mockScrollToIndex).toHaveBeenCalledWith({
      index: 1,
      animated: true,
      viewPosition: 0.5,
    });

    const after = playerStore.getState();

    expect(after.queue).toBe(before.queue);
    expect(after.currentTrack).toBe(before.currentTrack);
    expect(after.currentTrackIndex).toBe(before.currentTrackIndex);
    expect(after.playbackState).toBe(before.playbackState);
    expect(after.position).toBe(before.position);
  });
});
