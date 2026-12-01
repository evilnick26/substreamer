import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Modal, View } from 'react-native';

import { RadioInfiniteButton } from '../RadioInfiniteButton';
import { RadioInfiniteStyleIcon } from '../RadioInfiniteStyleIcon';
import { playbackSettingsStore } from '../../store/playbackSettingsStore';
import {
  selectRadioInfiniteProgressionStyle,
} from '../../services/playerService';

jest.mock('../../store/persistence/kvStorage', () =>
  require('../../store/persistence/__mocks__/kvStorage'),
);

jest.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    colors: {
      primary: '#ff6600',
      textPrimary: '#ffffff',
      textSecondary: '#888888',
      card: '#181818',
      inputBg: '#282828',
    },
  }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { style?: string }) =>
      options?.style ? key + ':' + options.style : key,
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({
    top: 24,
    right: 0,
    bottom: 24,
    left: 0,
  }),
}));

jest.mock('../../services/playerService', () => ({
  selectRadioInfiniteProgressionStyle:
    jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../RadioInfiniteStyleIcon', () => ({
  RadioInfiniteStyleIcon: jest.fn(() => null),
}));

let mockWindow = {
  width: 400,
  height: 800,
  scale: 1,
  fontScale: 1,
};

type MeasurementCallback = (
  x: number,
  y: number,
  width: number,
  height: number,
) => void;

const mockMeasurements: MeasurementCallback[] = [];

jest.mock(
  'react-native/Libraries/Utilities/useWindowDimensions',
  () => ({
    __esModule: true,
    default: () => mockWindow,
  }),
);

const mockSelect = jest.mocked(
  selectRadioInfiniteProgressionStyle,
);

const inactiveLabel =
  'radioInfiniteControlInactive:radioInfiniteStyleBalanced';

const activeLabel =
  'radioInfiniteControlActive:radioInfiniteStyleBalanced';

const options = [
  ['spontaneous', 'radioInfiniteStyleSpontaneous'],
  ['adventurous', 'radioInfiniteStyleAdventurous'],
  ['balanced', 'radioInfiniteStyleBalanced'],
  ['considered', 'radioInfiniteStyleConsidered'],
  ['user-defined', 'radioInfiniteStyleUserDefined'],
] as const;

function renderButton() {
  return render(<RadioInfiniteButton />);
}

function completeMeasurement(
  index = 0,
  x = 340,
  y = 680,
  width = 28,
  height = 28,
) {
  expect(mockMeasurements[index]).toBeDefined();

  act(() => {
    mockMeasurements[index](x, y, width, height);
  });
}

function openSelector(
  result: ReturnType<typeof renderButton>,
  label = inactiveLabel,
) {
  fireEvent.press(result.getByLabelText(label));
  completeMeasurement();
}

describe('RadioInfiniteButton (#99)', () => {
  let restoreMeasurementMock: (() => void) | undefined;

  beforeEach(async () => {
    await playbackSettingsStore.persist.rehydrate();

    playbackSettingsStore.setState(
      playbackSettingsStore.getInitialState(),
      true,
    );

    mockWindow = {
      width: 400,
      height: 800,
      scale: 1,
      fontScale: 1,
    };

    mockMeasurements.length = 0;
    jest.clearAllMocks();

    // The RN Jest environment supplies class-based View refs,
    // bypassing React Test Renderer's createNodeMock option.
    const ref = React.createRef<View>();
    const probe = render(<View ref={ref} />);

    try {
      expect(ref.current).not.toBeNull();

      const prototype = Object.getPrototypeOf(ref.current);

      const spy = jest
        .spyOn(prototype, 'measureInWindow')
        .mockImplementation((callback: unknown) => {
          mockMeasurements.push(
            callback as MeasurementCallback,
          );
        });

      restoreMeasurementMock = () => spy.mockRestore();
    } finally {
      probe.unmount();
    }
  });

  afterEach(() => {
    restoreMeasurementMock?.();
    restoreMeasurementMock = undefined;
  });

  it('displays the selected letter while inactive', () => {
    const { getByLabelText, UNSAFE_getByType } =
      renderButton();

    expect(getByLabelText(inactiveLabel)).toBeTruthy();

    expect(
      UNSAFE_getByType(RadioInfiniteStyleIcon).props,
    ).toMatchObject({
      progressionStyle: 'balanced',
      color: '#888888',
    });
  });

  it('uses the primary accent while RI is active', () => {
    playbackSettingsStore.getState().setRepeatMode('radio');

    const { getByLabelText, UNSAFE_getByType } =
      renderButton();

    expect(getByLabelText(activeLabel)).toBeTruthy();

    expect(
      UNSAFE_getByType(RadioInfiniteStyleIcon).props,
    ).toMatchObject({
      progressionStyle: 'balanced',
      color: '#ff6600',
    });
  });

  it('reacts to an external progression preference change', () => {
    const { getByLabelText, UNSAFE_getByType } =
      renderButton();

    act(() => {
      playbackSettingsStore.getState()
        .setRadioProgressionStyle('considered');
    });

    expect(
      getByLabelText(
        'radioInfiniteControlInactive:radioInfiniteStyleConsidered',
      ),
    ).toBeTruthy();

    expect(
      UNSAFE_getByType(RadioInfiniteStyleIcon).props
        .progressionStyle,
    ).toBe('considered');
  });

  it('reacts to conventional Repeat activation and deactivation', () => {
    const { getByLabelText, UNSAFE_getByType } =
      renderButton();

    act(() => {
      playbackSettingsStore.getState().setRepeatMode('radio');
    });

    expect(getByLabelText(activeLabel)).toBeTruthy();
    expect(
      UNSAFE_getByType(RadioInfiniteStyleIcon).props.color,
    ).toBe('#ff6600');

    act(() => {
      playbackSettingsStore.getState().setRepeatMode('all');
    });

    expect(getByLabelText(inactiveLabel)).toBeTruthy();
    expect(
      UNSAFE_getByType(RadioInfiniteStyleIcon).props.color,
    ).toBe('#888888');
  });

  it('opens without changing playback or progression preference', () => {
    const result = renderButton();

    openSelector(result);

    expect(
      result.getByLabelText('radioInfiniteStyleBalanced'),
    ).toBeTruthy();

    expect(mockSelect).not.toHaveBeenCalled();

    expect(playbackSettingsStore.getState()).toMatchObject({
      repeatMode: 'off',
      radioProgressionStyle: 'balanced',
    });
  });

  it.each(options)(
    'invokes the selection service for %s while inactive',
    (style, label) => {
      const result = renderButton();

      openSelector(result);

      fireEvent.press(result.getByLabelText(label));

      expect(mockSelect).toHaveBeenCalledTimes(1);
      expect(mockSelect).toHaveBeenCalledWith(style);

      expect(
        result.queryByLabelText('radioInfiniteStyleBalanced'),
      ).toBeNull();
    },
  );

  it.each(options)(
    'invokes the selection service for %s while active',
    (style, label) => {
      playbackSettingsStore.getState().setRepeatMode('radio');

      const result = renderButton();

      openSelector(result, activeLabel);

      fireEvent.press(result.getByLabelText(label));

      expect(mockSelect).toHaveBeenCalledTimes(1);
      expect(mockSelect).toHaveBeenCalledWith(style);

      expect(
        result.queryByLabelText('radioInfiniteStyleBalanced'),
      ).toBeNull();
    },
  );

  it('dismisses on an outside tap without invoking the service', () => {
    const result = renderButton();

    openSelector(result);

    fireEvent.press(
      result.getByTestId(
        'radio-infinite-selector-backdrop',
        { includeHiddenElements: true },
      ),
    );

    expect(mockSelect).not.toHaveBeenCalled();
    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
  });

  it('dismisses on a native close request without invoking the service', () => {
    const result = renderButton();

    openSelector(result);

    fireEvent(
      result.UNSAFE_getByType(Modal),
      'requestClose',
    );

    expect(mockSelect).not.toHaveBeenCalled();
    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
  });

  it('rejects an invalid native measurement', () => {
    const result = renderButton();

    fireEvent.press(result.getByLabelText(inactiveLabel));

    completeMeasurement(0, NaN, 680, 28, 28);

    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it('rejects a zero-sized anchor', () => {
    const result = renderButton();

    fireEvent.press(result.getByLabelText(inactiveLabel));

    completeMeasurement(0, 340, 680, 0, 28);

    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
  });

  it('dismisses an open selector when the window changes', () => {
    const result = renderButton();

    openSelector(result);

    mockWindow = {
      ...mockWindow,
      width: 800,
      height: 400,
    };

    result.rerender(<RadioInfiniteButton size={30} />);

    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it('ignores a pending measurement after a window change', () => {
    const result = renderButton();

    fireEvent.press(result.getByLabelText(inactiveLabel));

    mockWindow = {
      ...mockWindow,
      width: 800,
      height: 400,
    };

    result.rerender(<RadioInfiniteButton size={30} />);

    completeMeasurement();

    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();
    expect(mockSelect).not.toHaveBeenCalled();
  });

  it('ignores a superseded measurement callback', () => {
    const result = renderButton();

    fireEvent.press(result.getByLabelText(inactiveLabel));
    fireEvent.press(result.getByLabelText(inactiveLabel));

    expect(mockMeasurements).toHaveLength(2);

    completeMeasurement(0);

    expect(
      result.queryByLabelText('radioInfiniteStyleBalanced'),
    ).toBeNull();

    completeMeasurement(1);

    expect(
      result.getByLabelText('radioInfiniteStyleBalanced'),
    ).toBeTruthy();
  });

  it('safely handles a pending measurement after unmount', () => {
    const result = renderButton();

    fireEvent.press(result.getByLabelText(inactiveLabel));

    result.unmount();

    expect(() => completeMeasurement()).not.toThrow();
    expect(mockSelect).not.toHaveBeenCalled();
  });
});
