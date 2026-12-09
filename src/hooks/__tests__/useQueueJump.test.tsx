import { act, renderHook } from '@testing-library/react-native';
import type { FlashListRef } from '@shopify/flash-list';

import type { Child } from '@/services/subsonicService';
import { useQueueJump } from '../useQueueJump';
import { playbackSettingsStore } from '../../store/playbackSettingsStore';

jest.mock('../../store/playbackSettingsStore', () => ({
  playbackSettingsStore: jest.fn(),
}));

type QueueProps = {
  index: number | null;
  length: number;
  visible: boolean;
};

describe('useQueueJump — automatic Queue centring (#118)', () => {
  let enabled: boolean;

  beforeEach(() => {
    jest.clearAllMocks();
    enabled = true;

    (playbackSettingsStore as unknown as jest.Mock)
      .mockImplementation(
        (selector: (state: { autoCentreQueue: boolean }) => unknown) =>
          selector({ autoCentreQueue: enabled }),
      );
  });

  function setup(
    overrides: Partial<QueueProps> = {},
    keepMounted = true,
  ) {
    const scrollToIndex = jest.fn().mockResolvedValue(undefined);
    const closeOpenRow = jest.fn();

    const initialProps: QueueProps = {
      index: 10,
      length: 30,
      visible: true,
      ...overrides,
    };

    const rendered = renderHook(
      ({ index, length, visible }: QueueProps) =>
        useQueueJump(index, length, closeOpenRow, visible, keepMounted),
      { initialProps },
    );

    rendered.result.current.queueListRef.current = {
      scrollToIndex,
    } as unknown as FlashListRef<Child>;

    function ready() {
      act(() => {
        rendered.result.current.handleQueueLoad();
      });
    }

    function manualJump() {
      act(() => {
        rendered.result.current.handleJumpToNowPlaying();
      });
    }

    return {
      ...rendered,
      scrollToIndex,
      closeOpenRow,
      ready,
      manualJump,
    };
  }

  function centred(index: number) {
    return {
      index,
      animated: true,
      viewPosition: 0.5,
    };
  }

  it('waits for Queue readiness before automatically scrolling', () => {
    const q = setup();

    expect(q.scrollToIndex).not.toHaveBeenCalled();
    expect(q.closeOpenRow).not.toHaveBeenCalled();

    q.ready();

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
    expect(q.scrollToIndex).toHaveBeenCalledWith(centred(10));
    expect(q.closeOpenRow).toHaveBeenCalledTimes(1);
  });

  it('does not scroll when playback advances while Queue is open', () => {
    const q = setup();
    q.ready();

    q.rerender({ index: 11, length: 30, visible: true });
    q.rerender({ index: 12, length: 30, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
  });

  it('does not scroll when Queue contents change while open', () => {
    const q = setup();
    q.ready();

    q.rerender({ index: 10, length: 45, visible: true });
    q.rerender({ index: 10, length: 20, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
  });

  it('does not scroll twice on repeated readiness notifications', () => {
    const q = setup();

    q.ready();
    q.ready();
    q.ready();

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
  });

  it('centres the latest active entry when readiness is delayed', () => {
    const q = setup();

    q.rerender({ index: 12, length: 30, visible: true });
    q.ready();

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
    expect(q.scrollToIndex).toHaveBeenCalledWith(centred(12));
  });

  it('does not scroll while a mounted Queue is hidden', () => {
    const q = setup({ visible: false });

    q.ready();

    expect(q.scrollToIndex).not.toHaveBeenCalled();

    q.rerender({ index: 10, length: 30, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
    expect(q.scrollToIndex).toHaveBeenCalledWith(centred(10));
  });

  it('centres again when a persistently mounted Queue is reopened', () => {
    const q = setup();
    q.ready();

    q.rerender({ index: 10, length: 30, visible: false });
    q.rerender({ index: 14, length: 30, visible: false });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);

    q.rerender({ index: 14, length: 30, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(2);
    expect(q.scrollToIndex).toHaveBeenLastCalledWith(centred(14));
  });

  it('waits for fresh readiness when a conditional Queue reopens', () => {
    const q = setup({}, false);
    q.ready();

    q.rerender({ index: 10, length: 30, visible: false });
    q.rerender({ index: 15, length: 30, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);

    q.ready();

    expect(q.scrollToIndex).toHaveBeenCalledTimes(2);
    expect(q.scrollToIndex).toHaveBeenLastCalledWith(centred(15));
  });

  it('does not automatically scroll when the preference is disabled', () => {
    enabled = false;

    const q = setup();
    q.ready();

    q.rerender({ index: 11, length: 30, visible: true });

    expect(q.scrollToIndex).not.toHaveBeenCalled();
    expect(q.closeOpenRow).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'retains manual crosshair functionality when preference is %s',
    (preference) => {
      enabled = preference;

      const q = setup();
      q.ready();
      q.scrollToIndex.mockClear();
      q.closeOpenRow.mockClear();

      q.rerender({ index: 17, length: 30, visible: true });
      q.manualJump();

      expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
      expect(q.scrollToIndex).toHaveBeenCalledWith(centred(17));
      expect(q.closeOpenRow).toHaveBeenCalledTimes(1);
    },
  );

  it('does not scroll an already open Queue when preference is enabled', () => {
    enabled = false;

    const q = setup();
    q.ready();

    enabled = true;
    q.rerender({ index: 10, length: 30, visible: true });

    expect(q.scrollToIndex).not.toHaveBeenCalled();

    q.rerender({ index: 10, length: 30, visible: false });
    q.rerender({ index: 10, length: 30, visible: true });

    expect(q.scrollToIndex).toHaveBeenCalledTimes(1);
  });

  it.each([
    { index: null, length: 0 },
    { index: 0, length: 0 },
    { index: null, length: 30 },
    { index: -1, length: 30 },
    { index: 30, length: 30 },
    { index: 1.5, length: 30 },
    { index: NaN, length: 30 },
  ])('handles invalid active entry safely: %j', ({ index, length }) => {
    const q = setup({ index, length });

    q.ready();
    q.manualJump();

    expect(q.result.current.canJumpToNowPlaying).toBe(false);
    expect(q.scrollToIndex).not.toHaveBeenCalled();
    expect(q.closeOpenRow).not.toHaveBeenCalled();
  });

  it('does not unexpectedly scroll when an empty Queue gains tracks', () => {
    const q = setup({ index: null, length: 0 });
    q.ready();

    q.rerender({ index: 0, length: 10, visible: true });

    expect(q.scrollToIndex).not.toHaveBeenCalled();
  });
});
