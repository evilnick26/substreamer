import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsRadioInfiniteScreen } from '../settings-radio-infinite';
import { SettingsPlaybackScreen } from '../settings-playback';
import { playbackSettingsStore } from '../../store/playbackSettingsStore';
import {
  DEFAULT_RADIO_MIN_DURATION,
  DEFAULT_RADIO_MAX_DURATION,
} from '../../services/radioInfiniteDuration';

jest.mock('../../store/persistence/kvStorage', () =>
  require('../../store/persistence/__mocks__/kvStorage'),
);

jest.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    colors: {
      primary: '#ff6600',
      textPrimary: '#ffffff',
      textSecondary: '#888888',
      border: '#333333',
      card: '#1e1e1e',
      inputBg: '#2a2a2a',
    },
  }),
}));

jest.mock('expo-router/react-navigation', () => ({
  HeaderHeightContext: require('react').createContext(0),
}));

jest.mock('../../components/GradientBackground', () => ({
  GradientBackground: ({ children }: { children: React.ReactNode }) =>
    children,
}));

jest.mock('../../components/BottomChrome', () => ({
  BottomChrome: () => null,
}));

jest.mock('../../components/StreamFormatSheet', () => ({
  StreamFormatSheet: () => null,
}));

jest.mock('../../components/settings/BackgroundPlaybackCard', () => ({
  BackgroundPlaybackCard: () => null,
}));
jest.mock('../../components/settings/DownloadingCard', () => ({
  DownloadingCard: () => null,
}));
jest.mock('../../components/settings/EqualizerCard', () => ({
  EqualizerCard: () => null,
}));
jest.mock('../../components/settings/LookaheadCacheCard', () => ({
  LookaheadCacheCard: () => null,
}));
jest.mock('../../components/settings/PlaybackModeCard', () => ({
  PlaybackModeCard: () => null,
}));
jest.mock('../../components/settings/PlayerControlsCard', () => ({
  PlayerControlsCard: () => null,
}));
jest.mock('../../components/settings/RemoteControlsCard', () => ({
  RemoteControlsCard: () => null,
}));
jest.mock('../../components/settings/ReplayGainCard', () => ({
  ReplayGainCard: () => null,
}));
jest.mock('../../components/settings/SkipIntervalsCard', () => ({
  SkipIntervalsCard: () => null,
}));
jest.mock('../../components/settings/StreamingCard', () => ({
  StreamingCard: () => null,
}));

jest.mock('../../services/playerService', () => ({
  applyLookaheadCacheConfig: jest.fn(),
  applyPlaybackMode: jest.fn(),
  applyReplayGain: jest.fn(),
  updateRemoteCapabilities: jest.fn(),
}));

const mockConfirm = jest.fn();

jest.mock('../../hooks/useThemedAlert', () => ({
  useThemedAlert: () => ({ confirm: mockConfirm }),
}));

describe('Dedicated Radio Infinite Settings (#99)', () => {
  beforeEach(async () => {
    await playbackSettingsStore.persist.rehydrate();
    playbackSettingsStore.setState(
      playbackSettingsStore.getInitialState(),
      true,
    );
    jest.clearAllMocks();
  });

  it('renders the existing RI preferences on the dedicated screen', () => {
    render(<SettingsRadioInfiniteScreen />);

    expect(screen.getByText('Radio Infinite')).toBeTruthy();
    expect(screen.getByText('Repeat All')).toBeTruthy();
    expect(screen.getByText('1:30')).toBeTruthy();
    expect(screen.getByText('8:00')).toBeTruthy();
  });

  it('preserves and displays existing non-default preferences', () => {
    playbackSettingsStore.setState({
      radioMinDuration: 120,
      radioMaxDuration: 600,
    });

    render(<SettingsRadioInfiniteScreen />);

    expect(screen.getByText('2:00')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();

    expect(playbackSettingsStore.getState().radioMinDuration).toBe(120);
    expect(playbackSettingsStore.getState().radioMaxDuration).toBe(600);
  });

  it('allows duration restrictions to be reset independently', () => {
    playbackSettingsStore.setState({
      radioOfflineFallback: 'off',
      radioMinDuration: 120,
      radioMaxDuration: 600,
      radioProgressionStyle: 'considered',
    });

    render(<SettingsRadioInfiniteScreen />);

    // Locate the existing duration-reset control by its accessibility role.
    fireEvent.press(screen.getByRole('button', {
      name: /reset.*duration/i,
    }));

    expect(playbackSettingsStore.getState()).toMatchObject({
      radioMinDuration: DEFAULT_RADIO_MIN_DURATION,
      radioMaxDuration: DEFAULT_RADIO_MAX_DURATION,
      radioOfflineFallback: 'off',
      radioProgressionStyle: 'considered',
    });
  });

  it('no longer renders RI controls in Sound & Playback', () => {
    render(<SettingsPlaybackScreen />);

    expect(screen.queryByText('Radio Infinite')).toBeNull();
    expect(screen.queryByText('Repeat All')).toBeNull();
  });

  it('does not offer a Sound & Playback reset for RI-only changes', () => {
    // Existing Sound & Playback reset defaults differ from the store's
    // initial values for these three fields. Preserve that behaviour
    // while testing RI reset isolation (#99).
    playbackSettingsStore.setState({
      estimateContentLength: false,
      showSkipIntervalButtons: false,
      showSleepTimerButton: false,
    });

    render(<SettingsPlaybackScreen />);

    expect(screen.queryByText('Reset to Defaults')).toBeNull();

    act(() => {
      playbackSettingsStore.setState({
        radioOfflineFallback: 'off',
        radioMinDuration: 120,
        radioMaxDuration: 600,
        radioProgressionStyle: 'considered',
      });
    });

    expect(screen.queryByText('Reset to Defaults')).toBeNull();
  });

  it('preserves all RI preferences when Sound & Playback is reset', () => {
    const settings = playbackSettingsStore.getState();

    settings.setRadioPolicyOverride('considered', {
      target: 12,
      minimum: 8,
      requestSize: 25,
      refillThreshold: 3,
    });

    playbackSettingsStore.setState({
      maxBitRate: 128,
      radioOfflineFallback: 'off',
      radioMinDuration: 120,
      radioMaxDuration: 600,
      radioProgressionStyle: 'considered',
    });

    const overrides = playbackSettingsStore.getState().radioPolicyOverrides;

    render(<SettingsPlaybackScreen />);

    fireEvent.press(screen.getByText('Reset to Defaults'));

    expect(mockConfirm).toHaveBeenCalledTimes(1);

    act(() => {
      mockConfirm.mock.calls[0][0].onConfirm();
    });

    expect(playbackSettingsStore.getState()).toMatchObject({
      maxBitRate: null,
      radioOfflineFallback: 'off',
      radioMinDuration: 120,
      radioMaxDuration: 600,
      radioProgressionStyle: 'considered',
      radioPolicyOverrides: overrides,
    });
  });
});
