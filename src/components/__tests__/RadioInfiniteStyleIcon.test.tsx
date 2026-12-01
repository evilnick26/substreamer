jest.mock('react-native-svg', () => {
  const { View, Text } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Path: View,
    Text,
  };
});

jest.mock('../../hooks/useTransitionComplete', () => ({
  useTransitionComplete: jest.fn(() => true),
}));

import React from 'react';
import { act, render } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';

import { RadioInfiniteStyleIcon } from '../RadioInfiniteStyleIcon';
import { useTransitionComplete } from '../../hooks/useTransitionComplete';

const mockTransitionComplete = jest.mocked(useTransitionComplete);

beforeEach(() => {
  mockTransitionComplete.mockReturnValue(true);
});

describe('RadioInfiniteStyleIcon (#99)', () => {
  it.each([
    ['spontaneous', 'S'],
    ['adventurous', 'A'],
    ['balanced', 'B'],
    ['considered', 'C'],
    ['user-defined', 'U'],
  ] as const)(
    'renders the correct letter for %s',
    (progressionStyle, letter) => {
      const { getByText } = render(
        <RadioInfiniteStyleIcon
          progressionStyle={progressionStyle}
          color="#123456"
        />,
      );

      expect(getByText(letter)).toBeTruthy();
    },
  );

  it('uses the requested dimensions', () => {
    const { UNSAFE_getByType } = render(
      <RadioInfiniteStyleIcon
        progressionStyle="balanced"
        color="#123456"
        size={36}
      />,
    );

    const svg = UNSAFE_getByType(Svg);

    expect(svg.props.width).toBe(36);
    expect(svg.props.height).toBe(36);
  });

  it('defaults to a 28 dp footprint', () => {
    const { UNSAFE_getByType } = render(
      <RadioInfiniteStyleIcon
        progressionStyle="balanced"
        color="#123456"
      />,
    );

    const svg = UNSAFE_getByType(Svg);

    expect(svg.props.width).toBe(28);
    expect(svg.props.height).toBe(28);
  });

  it('applies the supplied colour to both outline and letter', () => {
    const { UNSAFE_getAllByType, UNSAFE_getByType } = render(
      <RadioInfiniteStyleIcon
        progressionStyle="balanced"
        color="#123456"
      />,
    );

    const outline = UNSAFE_getAllByType(Path).find(
      (node) => node.props.stroke === '#123456',
    );

    expect(outline).toBeDefined();
    expect(UNSAFE_getByType(SvgText).props.fill).toBe('#123456');
  });

  it('updates the letter and colour when props change', () => {
    const { rerender, getByText, queryByText, UNSAFE_getByType } = render(
      <RadioInfiniteStyleIcon
        progressionStyle="balanced"
        color="#123456"
      />,
    );

    rerender(
      <RadioInfiniteStyleIcon
        progressionStyle="considered"
        color="#654321"
      />,
    );

    expect(queryByText('B')).toBeNull();
    expect(getByText('C')).toBeTruthy();
    expect(UNSAFE_getByType(SvgText).props.fill).toBe('#654321');
  });

  it('reserves the icon footprint until deferred mounting completes', () => {
    let completeTransition: () => void = () => {
      throw new Error('Transition hook has not mounted');
    };

    mockTransitionComplete.mockImplementation(() => {
      const [complete, setComplete] = React.useState(false);
      completeTransition = () => setComplete(true);
      return complete;
    });

    const { UNSAFE_getByType, queryByText, getByText } = render(
      <RadioInfiniteStyleIcon
        progressionStyle="balanced"
        color="#123456"
        size={32}
      />,
    );

    expect(queryByText('B')).toBeNull();

    const placeholder = UNSAFE_getByType(View);

    expect(StyleSheet.flatten(placeholder.props.style)).toEqual({
      width: 32,
      height: 32,
    });

    act(() => {
      completeTransition();
    });

    expect(getByText('B')).toBeTruthy();
  });
});
