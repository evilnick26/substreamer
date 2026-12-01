jest.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    colors: {
      card: '#181818',
      primary: '#123456',
      textPrimary: '#ffffff',
      inputBg: '#282828',
    },
  }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('../RadioInfiniteStyleIcon', () => ({
  RadioInfiniteStyleIcon: jest.fn(() => null),
}));

import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { RadioInfiniteStyleSelector } from '../RadioInfiniteStyleSelector';

const options = [
  ['spontaneous', 'radioInfiniteStyleSpontaneous'],
  ['adventurous', 'radioInfiniteStyleAdventurous'],
  ['balanced', 'radioInfiniteStyleBalanced'],
  ['considered', 'radioInfiniteStyleConsidered'],
  ['user-defined', 'radioInfiniteStyleUserDefined'],
] as const;

function renderSelector() {
  const onSelect = jest.fn();
  const onDismiss = jest.fn();

  const result = render(
    <RadioInfiniteStyleSelector
      position={{
        x: 100,
        y: 200,
        width: 248,
        height: 56,
      }}
      selectedStyle="balanced"
      onSelect={onSelect}
      onDismiss={onDismiss}
    />,
  );

  return { ...result, onSelect, onDismiss };
}

describe('RadioInfiniteStyleSelector (#99)', () => {
  it('renders exactly five progression options in the agreed order', () => {
    const { getAllByRole } = renderSelector();

    const buttons = getAllByRole('button').filter(
      (button) =>
        button.props.accessibilityLabel !==
        'radioInfiniteDismissSelector',
    );

    expect(
      buttons.map((button) => button.props.accessibilityLabel),
    ).toEqual(options.map(([, label]) => label));
  });

  it('marks only the current progression style as selected', () => {
    const { getByLabelText } = renderSelector();

    for (const [style, label] of options) {
      expect(
        getByLabelText(label).props.accessibilityState.selected,
      ).toBe(style === 'balanced');
    }
  });

  it.each(options)(
    'reports selection of %s',
    (style, label) => {
      const { getByLabelText, onSelect, onDismiss } =
        renderSelector();

      fireEvent.press(getByLabelText(label));

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith(style);
      expect(onDismiss).not.toHaveBeenCalled();
    },
  );

  it('dismisses on an outside tap without selecting a style', () => {
    const { getByTestId, onSelect, onDismiss } =
      renderSelector();

    fireEvent.press(
      getByTestId('radio-infinite-selector-backdrop', {
        includeHiddenElements: true,
      }),
    );

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('dismisses on a native Modal close request', () => {
    const { UNSAFE_getByType, onSelect, onDismiss } =
      renderSelector();

    fireEvent(
      UNSAFE_getByType(Modal),
      'requestClose',
    );

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('does not select or dismiss anything on initial render', () => {
    const { onSelect, onDismiss } = renderSelector();

    expect(onSelect).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
