import { act, renderHook } from '@testing-library/react-native';
import { useDeferredQueueRestore } from '../useDeferredQueueRestore';
import { awaitKvHydration } from '../../store/persistence/rehydrate';
import { restorePersistedQueueAfterBoot } from '../../services/playerService';

jest.mock('../../store/persistence/rehydrate', () => ({
  awaitKvHydration: jest.fn(),
}));

jest.mock('../../services/playerService', () => ({
  restorePersistedQueueAfterBoot: jest.fn(),
}));

const mockAwaitKvHydration = jest.mocked(awaitKvHydration);
const mockRestore = jest.mocked(restorePersistedQueueAfterBoot);

function deferHydration(): () => void {
  let resolve!: () => void;

  const pending = new Promise<void>((done) => {
    resolve = done;
  });

  mockAwaitKvHydration.mockReturnValue(pending);

  return resolve;
}

describe('useDeferredQueueRestore (#99)', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockAwaitKvHydration.mockResolvedValue(undefined);
  });

  it('does not initiate restoration while startup is ineligible', () => {
    renderHook(() => useDeferredQueueRestore(false));

    expect(mockAwaitKvHydration).not.toHaveBeenCalled();
    expect(mockRestore).not.toHaveBeenCalled();
  });

  it('waits for KV hydration before restoring the queue', async () => {
    const resolve = deferHydration();

    renderHook(() => useDeferredQueueRestore(true));

    expect(mockAwaitKvHydration).toHaveBeenCalledTimes(1);
    expect(mockRestore).not.toHaveBeenCalled();

    await act(async () => {
      resolve();
    });

    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  it('restores when startup becomes eligible', async () => {
    const { rerender } = renderHook<void, { eligible: boolean }>(
      ({ eligible }) => useDeferredQueueRestore(eligible),
      { initialProps: { eligible: false } },
    );

    expect(mockRestore).not.toHaveBeenCalled();

    await act(async () => {
      rerender({ eligible: true });
    });

    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  it('cancels restoration when eligibility is withdrawn during hydration', async () => {
    const resolve = deferHydration();

    const { rerender } = renderHook<void, { eligible: boolean }>(
      ({ eligible }) => useDeferredQueueRestore(eligible),
      { initialProps: { eligible: true } },
    );

    rerender({ eligible: false });

    await act(async () => {
      resolve();
    });

    expect(mockRestore).not.toHaveBeenCalled();
  });

  it('allows a new attempt after an earlier attempt was cancelled', async () => {
    const resolveFirst = deferHydration();

    const { rerender } = renderHook<void, { eligible: boolean }>(
      ({ eligible }) => useDeferredQueueRestore(eligible),
      { initialProps: { eligible: true } },
    );

    rerender({ eligible: false });

    const resolveSecond = deferHydration();

    rerender({ eligible: true });

    await act(async () => {
      resolveFirst();
    });

    expect(mockRestore).not.toHaveBeenCalled();

    await act(async () => {
      resolveSecond();
    });

    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  it('does not restore again after a successful restoration', async () => {
    const { rerender } = renderHook<void, { eligible: boolean }>(
      ({ eligible }) => useDeferredQueueRestore(eligible),
      { initialProps: { eligible: true } },
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockRestore).toHaveBeenCalledTimes(1);

    rerender({ eligible: false });

    await act(async () => {
      rerender({ eligible: true });
    });

    expect(mockRestore).toHaveBeenCalledTimes(1);
    expect(mockAwaitKvHydration).toHaveBeenCalledTimes(1);
  });

  it('does not restore after unmounting during hydration', async () => {
    const resolve = deferHydration();

    const { unmount } = renderHook(
      () => useDeferredQueueRestore(true),
    );

    unmount();

    await act(async () => {
      resolve();
    });

    expect(mockRestore).not.toHaveBeenCalled();
  });
});
