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

    expect(screen.getByText('Offline Behaviour')).toBeTruthy();
    expect(screen.getByText('Track Duration')).toBeTruthy();
    expect(screen.queryByText('Radio Infinite')).toBeNull();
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
    expect(screen.queryByText('Offline Behaviour')).toBeNull();
    expect(screen.queryByText('Track Duration')).toBeNull();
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
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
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

describe('Radio Infinite progression configuration (#99)', () => {
  beforeEach(async () => {
    await playbackSettingsStore.persist.rehydrate();
    playbackSettingsStore.setState(
      playbackSettingsStore.getInitialState(),
      true,
    );
    jest.clearAllMocks();
  });

  function selectStyle(current: string, next: string): void {
    fireEvent.press(screen.getByRole('radio', {
      name: `Select ${next}`,
    }));
    fireEvent.press(screen.getByRole('button', {
      name: `Configure ${current}`,
    }));
    fireEvent.press(screen.getByRole('button', {
      name: `Configure ${next}`,
    }));
  }

  function step(
    direction: 'Increase' | 'Decrease',
    parameter: string,
  ): void {
    fireEvent.press(screen.getByRole('button', {
      name: `${direction} ${parameter}`,
    }));
  }

  function expectValue(parameter: string, value: number): void {
    expect(
      screen.getByLabelText(`${parameter}: ${value}`),
    ).toBeTruthy();
  }

  it('displays all five headers with only the selected style expanded', () => {
    render(<SettingsRadioInfiniteScreen />);

    for (const label of [
      'Spontaneous', 'Adventurous', 'Balanced',
      'Considered', 'User-defined',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();

      expect(screen.getByRole('radio', {
        name: `Select ${label}`,
      }).props.accessibilityState.checked).toBe(label === 'Balanced');

      expect(screen.getByRole('button', {
        name: `Configure ${label}`,
      }).props.accessibilityState.expanded).toBe(label === 'Balanced');
    }
  });

  it('initially expands a non-default selected style', () => {
    playbackSettingsStore.setState({
      radioProgressionStyle: 'considered',
    });

    render(<SettingsRadioInfiniteScreen />);

    expect(screen.getByTestId('radio-infinite-policy-considered'))
      .toBeTruthy();
    expect(screen.queryByTestId('radio-infinite-policy-balanced'))
      .toBeNull();
  });

  it('expands multiple cards without changing playback configuration', () => {
    playbackSettingsStore.setState({ repeatMode: 'radio' });

    render(<SettingsRadioInfiniteScreen />);

    const before = playbackSettingsStore.getState();

    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Adventurous',
    }));

    expect(screen.getByTestId('radio-infinite-policy-balanced'))
      .toBeTruthy();
    expect(screen.getByTestId('radio-infinite-policy-adventurous'))
      .toBeTruthy();

    expect(playbackSettingsStore.getState()).toBe(before);

    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Adventurous',
    }));

    expect(screen.queryByTestId('radio-infinite-policy-adventurous'))
      .toBeNull();
    expect(playbackSettingsStore.getState()).toBe(before);
  });

  it('selects a style without changing card expansion', () => {
    render(<SettingsRadioInfiniteScreen />);

    fireEvent.press(screen.getByRole('radio', {
      name: 'Select Adventurous',
    }));

    expect(playbackSettingsStore.getState()).toMatchObject({
      radioProgressionStyle: 'adventurous',
      repeatMode: 'off',
    });

    expect(screen.getByTestId('radio-infinite-policy-balanced'))
      .toBeTruthy();
    expect(screen.queryByTestId('radio-infinite-policy-adventurous'))
      .toBeNull();
  });

  it('edits and resets an unselected style independently', () => {
    playbackSettingsStore.setState({ repeatMode: 'radio' });

    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Refill target');

    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Balanced',
    }));
    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Adventurous',
    }));

    step('Increase', 'Refill target');
    expectValue('Refill target', 6);

    expect(playbackSettingsStore.getState()).toMatchObject({
      radioProgressionStyle: 'balanced',
      repeatMode: 'radio',
      radioPolicyOverrides: {
        balanced: { target: 11 },
        adventurous: { target: 6 },
      },
    });

    fireEvent.press(screen.getByRole('button', {
      name: 'Reset Adventurous to defaults',
    }));

    expectValue('Refill target', 5);
    expect(playbackSettingsStore.getState().radioPolicyOverrides)
      .toMatchObject({ balanced: { target: 11 } });
    expect(playbackSettingsStore.getState().radioPolicyOverrides.adventurous)
      .toBeUndefined();
    expect(playbackSettingsStore.getState().radioProgressionStyle)
      .toBe('balanced');
    expect(playbackSettingsStore.getState().repeatMode)
      .toBe('radio');
  });

  it('displays the default lifespan and effective range', () => {
    render(<SettingsRadioInfiniteScreen />);

    expectValue('Base lifespan', 4);
    expectValue('Variance amount', 1);
    expect(screen.getByLabelText('Variance')).toBeTruthy();
    expect(screen.getByText('Variance direction')).toBeTruthy();
    expect(screen.getByText('Both')).toBeTruthy();
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 3–5 successful refills, chosen at random.',
    )).toBeTruthy();
  });

  it('updates the effective range using bounded lifespan steppers', () => {
    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Base lifespan');
    expectValue('Base lifespan', 5);
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 4–6 successful refills, chosen at random.',
    )).toBeTruthy();

    expect(screen.getByLabelText('Increase Base lifespan')
      .props.accessibilityState.disabled).toBe(true);

    for (let index = 0; index < 4; index += 1) {
      step('Increase', 'Variance amount');
    }

    expectValue('Variance amount', 5);
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 1–10 successful refills, chosen at random.',
    )).toBeTruthy();

    expect(screen.getByLabelText('Increase Variance amount')
      .props.accessibilityState.disabled).toBe(true);
  });

  it('enforces the lower lifespan stepper bounds', () => {
    render(<SettingsRadioInfiniteScreen />);

    for (let index = 0; index < 3; index += 1) {
      step('Decrease', 'Base lifespan');
    }

    expectValue('Base lifespan', 1);
    expectValue('Variance amount', 1);

    expect(screen.getByLabelText('Decrease Base lifespan')
      .props.accessibilityState.disabled).toBe(true);

    expect(screen.getByLabelText('Decrease Variance amount')
      .props.accessibilityState.disabled).toBe(true);

    expect(screen.getByText(
      'Normal Primary Seed lifespan: 1–2 successful refills, chosen at random.',
    )).toBeTruthy();
  });

  it('retains a non-default variance direction while disabled', () => {
    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Variance amount');

    fireEvent.press(screen.getByText('Both'));
    fireEvent.press(screen.getByText('Higher'));

    fireEvent(
      screen.getByLabelText('Variance'),
      'valueChange',
      false,
    );

    expect(screen.queryByText('Variance direction')).toBeNull();
    expect(screen.queryByText('Variance amount')).toBeNull();

    expect(playbackSettingsStore.getState()
      .radioPolicyOverrides.balanced).toMatchObject({
        primarySeedVarianceEnabled: false,
        primarySeedVarianceAmount: 2,
        primarySeedVarianceType: 'HIGHER',
      });

    fireEvent(
      screen.getByLabelText('Variance'),
      'valueChange',
      true,
    );

    expectValue('Variance amount', 2);
    expect(screen.getByText('Higher')).toBeTruthy();

    expect(screen.getByText(
      'Normal Primary Seed lifespan: 4–6 successful refills, chosen at random.',
    )).toBeTruthy();
  });

  it('hides variance controls without discarding their values', () => {
    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Variance amount');

    fireEvent(
      screen.getByLabelText('Variance'),
      'valueChange',
      false,
    );

    expect(screen.queryByText('Variance amount')).toBeNull();
    expect(screen.queryByText('Variance direction')).toBeNull();
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 4 successful refills.',
    )).toBeTruthy();

    expect(playbackSettingsStore.getState()
      .radioPolicyOverrides.balanced).toMatchObject({
        primarySeedVarianceEnabled: false,
        primarySeedVarianceAmount: 2,
        primarySeedVarianceType: 'BOTH',
      });

    fireEvent(
      screen.getByLabelText('Variance'),
      'valueChange',
      true,
    );

    expectValue('Variance amount', 2);
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 2–6 successful refills, chosen at random.',
    )).toBeTruthy();
  });

  it('updates the lifespan when the variance direction changes', () => {
    render(<SettingsRadioInfiniteScreen />);

    fireEvent.press(screen.getByText('Both'));
    fireEvent.press(screen.getByText('Higher'));

    expect(screen.getByText(
      'Normal Primary Seed lifespan: 4–5 successful refills, chosen at random.',
    )).toBeTruthy();

    fireEvent.press(screen.getByText('Higher'));
    fireEvent.press(screen.getByText('Lower'));

    expect(screen.getByText(
      'Normal Primary Seed lifespan: 3–4 successful refills, chosen at random.',
    )).toBeTruthy();

    expect(playbackSettingsStore.getState()
      .radioPolicyOverrides.balanced).toMatchObject({
        primarySeedVarianceType: 'LOWER',
      });
  });

  it('edits and resets lifespan settings for an inactive style', () => {
    playbackSettingsStore.setState({ repeatMode: 'radio' });

    render(<SettingsRadioInfiniteScreen />);

    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Balanced',
    }));
    fireEvent.press(screen.getByRole('button', {
      name: 'Configure Adventurous',
    }));

    step('Increase', 'Base lifespan');

    expect(playbackSettingsStore.getState()).toMatchObject({
      radioProgressionStyle: 'balanced',
      repeatMode: 'radio',
      radioPolicyOverrides: {
        adventurous: { primarySeedBase: 5 },
      },
    });

    expect(playbackSettingsStore.getState()
      .radioPolicyOverrides.balanced).toBeUndefined();

    fireEvent.press(screen.getByRole('button', {
      name: 'Reset Adventurous to defaults',
    }));

    expectValue('Base lifespan', 4);
    expect(screen.getByText(
      'Normal Primary Seed lifespan: 3–5 successful refills, chosen at random.',
    )).toBeTruthy();

    expect(playbackSettingsStore.getState()
      .radioPolicyOverrides.adventurous).toBeUndefined();
  });

  it('displays Balanced and its factory policy initially', () => {
    render(<SettingsRadioInfiniteScreen />);

    expect(screen.getByText('Balanced')).toBeTruthy();
    expectValue('Refill target', 10);
    expectValue('Minimum acceptable', 5);
    expectValue('AMA request size', 20);
    expectValue('Refill threshold', 3);

    expect(
      screen.queryByText('Reset Balanced to defaults'),
    ).toBeNull();
  });

  it.each([
    ['Spontaneous', 'spontaneous', 3, 3, 8, 1],
    ['Adventurous', 'adventurous', 5, 3, 10, 2],
    ['Considered', 'considered', 15, 10, 30, 4],
    ['User-defined', 'user-defined', 10, 5, 20, 3],
  ] as const)(
    'selects %s without activating Radio Infinite',
    (label, style, target, minimum, requestSize, threshold) => {
      playbackSettingsStore.setState({ repeatMode: 'off' });

      render(<SettingsRadioInfiniteScreen />);

      selectStyle('Balanced', label);

      expect(playbackSettingsStore.getState()).toMatchObject({
        radioProgressionStyle: style,
        repeatMode: 'off',
      });

      expectValue('Refill target', target);
      expectValue('Minimum acceptable', minimum);
      expectValue('AMA request size', requestSize);
      expectValue('Refill threshold', threshold);

      selectStyle(label, 'Balanced');

      expect(playbackSettingsStore.getState()).toMatchObject({
        radioProgressionStyle: 'balanced',
        repeatMode: 'off',
      });
    },
  );

  it('preserves active Radio Infinite when changing style', () => {
    playbackSettingsStore.setState({ repeatMode: 'radio' });

    render(<SettingsRadioInfiniteScreen />);

    selectStyle('Balanced', 'Adventurous');

    expect(playbackSettingsStore.getState()).toMatchObject({
      radioProgressionStyle: 'adventurous',
      repeatMode: 'radio',
    });
  });

  it.each([
    ['Refill target', 'target', 10],
    ['Minimum acceptable', 'minimum', 5],
    ['AMA request size', 'requestSize', 20],
    ['Refill threshold', 'refillThreshold', 3],
  ] as const)(
    'increments and decrements %s',
    (label, field, initial) => {
      render(<SettingsRadioInfiniteScreen />);

      step('Increase', label);

      expectValue(label, initial + 1);
      expect(
        playbackSettingsStore.getState()
          .radioPolicyOverrides.balanced?.[field],
      ).toBe(initial + 1);

      step('Decrease', label);

      expectValue(label, initial);
      expect(
        playbackSettingsStore.getState()
          .radioPolicyOverrides.balanced?.[field],
      ).toBe(initial);
    },
  );

  it('enforces the relationship between target and minimum', () => {
    render(<SettingsRadioInfiniteScreen />);

    selectStyle('Balanced', 'Spontaneous');

    expect(screen.getByRole('button', {
      name: 'Decrease Refill target',
    })).toBeDisabled();

    expect(screen.getByRole('button', {
      name: 'Increase Minimum acceptable',
    })).toBeDisabled();

    step('Increase', 'Refill target');
    step('Increase', 'Minimum acceptable');

    expectValue('Refill target', 4);
    expectValue('Minimum acceptable', 4);

    expect(screen.getByRole('button', {
      name: 'Decrease Refill target',
    })).toBeDisabled();

    step('Decrease', 'Minimum acceptable');
    step('Decrease', 'Refill target');

    expectValue('Refill target', 3);
    expectValue('Minimum acceptable', 3);
  });

  it.each([
    ['Refill target', 'target', 1, 30],
    ['Minimum acceptable', 'minimum', 1, 30],
    ['AMA request size', 'requestSize', 1, 30],
    ['Refill threshold', 'refillThreshold', 0, 15],
  ] as const)(
    'enforces absolute bounds for %s',
    (label, field, lower, upper) => {
      const settings = playbackSettingsStore.getState();

      settings.setRadioPolicyOverride('balanced', {
        target: field === 'target' ? 1 : 30,
        minimum: 1,
        requestSize: 1,
        refillThreshold: 0,
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH' as const,
      });

      render(<SettingsRadioInfiniteScreen />);

      expectValue(label, lower);

      expect(screen.getByRole('button', {
        name: `Decrease ${label}`,
      })).toBeDisabled();

      act(() => {
        playbackSettingsStore.getState().setRadioPolicyOverride(
          'balanced',
          {
            target: 30,
            minimum: field === 'minimum' ? 30 : 1,
            requestSize: 30,
            refillThreshold: 15,
            primarySeedBase: 4,
            primarySeedVarianceEnabled: true,
            primarySeedVarianceAmount: 1,
            primarySeedVarianceType: 'BOTH' as const,
          },
        );
      });

      expectValue(label, upper);

      expect(screen.getByRole('button', {
        name: `Increase ${label}`,
      })).toBeDisabled();
    },
  );

  it('uses current policy values during rapid successive presses', () => {
    render(<SettingsRadioInfiniteScreen />);

    const increase = screen.getByRole('button', {
      name: 'Increase Refill target',
    });

    act(() => {
      for (let index = 0; index < 25; index++) {
        fireEvent.press(increase);
      }
    });

    expectValue('Refill target', 30);

    expect(
      playbackSettingsStore.getState()
        .radioPolicyOverrides.balanced?.target,
    ).toBe(30);

    expect(screen.getByRole('button', {
      name: 'Increase Refill target',
    })).toBeDisabled();
  });

  it('retains independent edits when switching styles', () => {
    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Refill target');
    expectValue('Refill target', 11);

    selectStyle('Balanced', 'User-defined');
    expectValue('Refill target', 10);

    step('Decrease', 'Refill target');
    expectValue('Refill target', 9);

    selectStyle('User-defined', 'Balanced');
    expectValue('Refill target', 11);

    selectStyle('Balanced', 'User-defined');
    expectValue('Refill target', 9);

    expect(playbackSettingsStore.getState().radioPolicyOverrides)
      .toMatchObject({
        balanced: { target: 11 },
        'user-defined': { target: 9 },
      });
  });

  it('resets only the selected policy override', () => {
    render(<SettingsRadioInfiniteScreen />);

    step('Increase', 'Refill target');

    selectStyle('Balanced', 'User-defined');
    step('Decrease', 'Refill target');

    fireEvent.press(screen.getByRole('button', {
      name: 'Reset User-defined to defaults',
    }));

    expectValue('Refill target', 10);

    const settings = playbackSettingsStore.getState();

    expect(settings.radioProgressionStyle).toBe('user-defined');
    expect(settings.radioPolicyOverrides['user-defined'])
      .toBeUndefined();
    expect(settings.radioPolicyOverrides.balanced?.target).toBe(11);

    expect(
      screen.queryByText('Reset User-defined to defaults'),
    ).toBeNull();
  });
});

describe('Global Radio Infinite settings reset (#99)', () => {
  const resetLabel = 'Reset all Radio Infinite settings';

  beforeEach(async () => {
    await playbackSettingsStore.persist.rehydrate();
    playbackSettingsStore.setState(
      playbackSettingsStore.getInitialState(),
      true,
    );
    jest.clearAllMocks();
  });

  it('hides the global reset when RI preferences are at defaults', () => {
    render(<SettingsRadioInfiniteScreen />);

    expect(screen.queryByText(resetLabel)).toBeNull();
  });

  it('does not treat active Radio Infinite as a changed preference', () => {
    playbackSettingsStore.setState({ repeatMode: 'radio' });

    render(<SettingsRadioInfiniteScreen />);

    expect(screen.queryByText(resetLabel)).toBeNull();
  });

  it.each([
    ['selected style', { radioProgressionStyle: 'considered' }],
    ['offline fallback', { radioOfflineFallback: 'off' }],
    ['minimum duration', { radioMinDuration: 120 }],
    ['maximum duration', { radioMaxDuration: 600 }],
  ] as const)(
    'offers the global reset for a changed %s',
    (_label, changes) => {
      playbackSettingsStore.setState(changes);

      render(<SettingsRadioInfiniteScreen />);

      expect(screen.getByRole('button', {
        name: resetLabel,
      })).toBeTruthy();
    },
  );

  it('detects overrides belonging to an unselected style', () => {
    playbackSettingsStore.getState().setRadioPolicyOverride(
      'considered',
      {
        target: 16,
        minimum: 10,
        requestSize: 30,
        refillThreshold: 4,
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH' as const,
      },
    );

    render(<SettingsRadioInfiniteScreen />);

    expect(screen.getByText('Balanced')).toBeTruthy();

    expect(screen.getByRole('button', {
      name: resetLabel,
    })).toBeTruthy();
  });

  it('does not reset preferences before confirmation', () => {
    playbackSettingsStore.setState({
      radioProgressionStyle: 'considered',
      radioOfflineFallback: 'off',
      radioMinDuration: 120,
      radioMaxDuration: 600,
    });

    const previous = playbackSettingsStore.getState();

    render(<SettingsRadioInfiniteScreen />);

    fireEvent.press(screen.getByRole('button', {
      name: resetLabel,
    }));

    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(playbackSettingsStore.getState()).toBe(previous);
    expect(screen.getByText('Considered')).toBeTruthy();
  });

  it.each(['off', 'radio'] as const)(
    'resets all RI preferences while preserving repeat mode %s',
    (repeatMode) => {
      const settings = playbackSettingsStore.getState();

      settings.setRadioPolicyOverride('balanced', {
        target: 12,
        minimum: 6,
        requestSize: 24,
        refillThreshold: 5,
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH' as const,
      });

      settings.setRadioPolicyOverride('user-defined', {
        target: 8,
        minimum: 4,
        requestSize: 16,
        refillThreshold: 2,
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH' as const,
      });

      playbackSettingsStore.setState({
        repeatMode,
        radioProgressionStyle: 'user-defined',
        radioOfflineFallback: 'off',
        radioMinDuration: 120,
        radioMaxDuration: 600,
        maxBitRate: 128,
        showSkipIntervalButtons: true,
        showSleepTimerButton: true,
      });

      render(<SettingsRadioInfiniteScreen />);

      fireEvent.press(screen.getByRole('button', {
        name: resetLabel,
      }));

      expect(mockConfirm).toHaveBeenCalledTimes(1);

      act(() => {
        mockConfirm.mock.calls[0][0].onConfirm();
      });

      expect(playbackSettingsStore.getState()).toMatchObject({
        repeatMode,
        radioProgressionStyle: 'balanced',
        radioOfflineFallback: 'all',
        radioMinDuration: DEFAULT_RADIO_MIN_DURATION,
        radioMaxDuration: DEFAULT_RADIO_MAX_DURATION,
        maxBitRate: 128,
        showSkipIntervalButtons: true,
        showSleepTimerButton: true,
      });

      expect(
        playbackSettingsStore.getState().radioPolicyOverrides,
      ).toEqual({});

      expect(screen.getByText('Balanced')).toBeTruthy();
      expect(screen.getByText('Repeat All')).toBeTruthy();
      expect(screen.getByText('1:30')).toBeTruthy();
      expect(screen.getByText('8:00')).toBeTruthy();

      expect(screen.queryByText(resetLabel)).toBeNull();
      expect(
        screen.queryByText('Reset Balanced to defaults'),
      ).toBeNull();
      expect(
        screen.queryByText('Reset duration limits'),
      ).toBeNull();
    },
  );
});
