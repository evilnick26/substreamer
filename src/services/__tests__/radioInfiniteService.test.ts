/** Issue #077: Radio Infinite refill orchestration tests. */
import type { Child } from 'subsonic-api';

const mockAppendRecommendations = jest.fn();
const mockGetSong = jest.fn();
const mockGetRandomSongs = jest.fn();
let mockQueue: Child[] = [];
let mockIndex = 0;
let mockMode = 'radio';
let mockGeneration = 0;
let mockMinDuration = 90;
let mockMaxDuration: number | null = 480;
let mockOffline = false;
let mockAuth = {
  isLoggedIn: true,
  username: 'tester',
  password: 'secret',
  legacyAuth: false,
  serverUrl: 'https://music.example.test',
};

jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: jest.fn(async () => new Uint8Array(16)),
  digestStringAsync: jest.fn(async () => 'test-token'),
  CryptoDigestAlgorithm: { MD5: 'MD5' },
  CryptoEncoding: { HEX: 'hex' },
}));
jest.mock('../radioInfiniteLogger', () => ({
  logRadioInfinite: jest.fn(),
}));
jest.mock('../playerService', () => ({
  appendRadioInfiniteRecommendations: (...args: unknown[]) =>
    mockAppendRecommendations(...args),
}));
jest.mock('../subsonicService', () => ({
  getApi: () => ({ getSong: mockGetSong }),
  getRandomSongs: (...args: unknown[]) =>
    mockGetRandomSongs(...args),
}));
jest.mock('../../store/authStore', () => ({ authStore: { getState: () => mockAuth } }));
jest.mock('../../store/offlineModeStore', () => ({ offlineModeStore: { getState: () => ({ offlineMode: mockOffline }) } }));
// Use the real progression state and actions, with controlled playback
// context for the refill orchestration tests (#99).
jest.mock('../../store/persistence/kvStorage', () =>
  require('../../store/persistence/__mocks__/kvStorage'),
);
jest.mock('../../store/playbackSettingsStore', () => {
  const actual = jest.requireActual<
    typeof import('../../store/playbackSettingsStore')
  >('../../store/playbackSettingsStore');

  return {
    ...actual,
    playbackSettingsStore: {
      ...actual.playbackSettingsStore,
      getState: () => ({
        ...actual.playbackSettingsStore.getState(),
        repeatMode: mockMode,
        repeatGeneration: mockGeneration,
        radioMinDuration: mockMinDuration,
        radioMaxDuration: mockMaxDuration,
      }),
    },
  };
});
jest.mock('../../store/playerStore', () => ({
  playerStore: { getState: () => ({ queue: mockQueue, currentTrackIndex: mockIndex }) },
}));

import {
  refillRadioInfinite,
  requestRadioInfiniteRefill,
} from '../radioInfiniteService';
import {
  getRadioInfiniteProgressionStyle,
  setRadioInfiniteProgressionStyle,
  setRadioInfiniteRefillPolicy,
  resetRadioInfiniteRefillPolicy,
  resetAllRadioInfiniteRefillPolicies,
} from '../radioInfinitePolicy';
import type {
  RadioInfiniteProgressionStyle,
  RadioInfiniteRefillPolicy,
} from '../radioInfinitePolicy';
import { logRadioInfinite } from '../radioInfiniteLogger';
import { radioInfiniteSeedSession } from '../radioInfiniteSeed';

const song = (id: string, artist: string, title: string, album = 'Album'): Child => ({
  id, artist, title, album, isDir: false, duration: 180,
});
const initial = () => [song('q1', 'Seed A', 'First'), song('q2', 'Seed B', 'Second')];

async function waitForBridgeRequest(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if ((globalThis.fetch as jest.Mock).mock.calls.length > 0) {
      return;
    }

    await new Promise<void>(resolve => setImmediate(resolve));
  }

  throw new Error('Expected bridge request did not start.');
}

let originalFetch: typeof globalThis.fetch;
let infoSpy: jest.SpyInstance;

beforeAll(() => {
  originalFetch = globalThis.fetch;
  infoSpy = jest.spyOn(console, 'info').mockImplementation(() => undefined);
});
afterAll(() => {
  globalThis.fetch = originalFetch;
  infoSpy.mockRestore();
});

beforeEach(() => {
  resetAllRadioInfiniteRefillPolicies();
  setRadioInfiniteProgressionStyle('balanced');
  (logRadioInfinite as jest.Mock).mockClear();
  mockQueue = initial();
  mockIndex = 1;

  radioInfiniteSeedSession.restore({
    primarySeedId: 'q2',
    remainingRefills: 3,
  });
  mockMode = 'radio';
  mockGeneration = 0;
  mockMinDuration = 90;
  mockMaxDuration = 480;
  mockOffline = false;
  mockAuth = {
    isLoggedIn: true, username: 'tester', password: 'secret',
    legacyAuth: false, serverUrl: 'https://music.example.test',
  };
  mockGetSong.mockReset();
  mockGetRandomSongs.mockReset();
  mockGetRandomSongs.mockResolvedValue([]);
  mockAppendRecommendations.mockReset();
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
    status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`),
  }));
  mockAppendRecommendations.mockImplementation(async (tracks: Child[]) => {
    mockQueue = [...mockQueue, ...tracks];
    return tracks;
  });
  globalThis.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ song_ids: ['a', 'b'] }),
  })) as unknown as typeof fetch;
});

test('appends resolved eligible recommendations in bridge order', async () => {
  await expect(refillRadioInfinite()).resolves.toBe(2);
  expect(mockGetSong).toHaveBeenCalledTimes(2);
  expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id)).toEqual(['a', 'b']);
  expect(mockQueue.map(s => s.id)).toEqual(['q1', 'q2', 'a', 'b']);
  const body = JSON.parse((globalThis.fetch as jest.Mock).mock.calls[0][1].body);
  expect(body).toEqual({
    username: 'tester',
    token: 'test-token',
    salt: '0'.repeat(32),
    seed_ids: ['q2', 'q1'],
    count: 20,
  });
});

test('prefilters queue IDs and duplicate bridge IDs before getSong', async () => {
  globalThis.fetch = jest.fn(async () => ({
    ok: true, json: async () => ({ song_ids: ['q1', 'a', 'a', 'b'] }),
  })) as unknown as typeof fetch;
  await expect(refillRadioInfinite()).resolves.toBe(2);
  expect(mockGetSong.mock.calls.map(([arg]) => arg.id)).toEqual(['a', 'b']);
});

test('applies metadata deduplication and adjacency before appending', async () => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
    status: 'ok',
    song: id === 'a' ? song('a', 'Seed A', 'First') :
      id === 'b' ? song('b', 'Seed B', 'New song') : song(id, 'New Artist', 'New song'),
  }));
  globalThis.fetch = jest.fn(async () => ({
    ok: true, json: async () => ({ song_ids: ['a', 'b', 'c'] }),
  })) as unknown as typeof fetch;
  await expect(refillRadioInfinite()).resolves.toBe(1);
  expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id)).toEqual(['c']);
});

test('does not append when all resolved recommendations are filtered', async () => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
    status: 'ok', song: song(id, 'Seed A', 'First'),
  }));
  await expect(refillRadioInfinite()).resolves.toBe(0);
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
});

test('returns actual appended count if the player drops unplayable tracks', async () => {
  mockAppendRecommendations.mockImplementation(async (tracks: Child[]) => {
    mockQueue = [...mockQueue, tracks[0]];
    return [tracks[0]];
  });
  await expect(refillRadioInfinite()).resolves.toBe(1);
  expect(mockAppendRecommendations.mock.calls[0][0]).toHaveLength(2);
});

test.each(['failed', 'fail'])(
  'skips an unavailable recommendation with status %s and preserves bridge order',
  async (status) => {
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ song_ids: ['a', 'b', 'c'] }),
    })) as unknown as typeof fetch;

    mockGetSong.mockImplementation(async ({ id }: { id: string }) =>
      id === 'b'
        ? { status, error: { code: 70, message: 'Song not found' } }
        : { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) },
    );

    await expect(refillRadioInfinite()).resolves.toBe(2);
    expect(mockGetSong).toHaveBeenCalledTimes(3);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id))
      .toEqual(['a', 'c']);
    expect(mockQueue.map(s => s.id)).toEqual(['q1', 'q2', 'a', 'c']);

    expect(logRadioInfinite).toHaveBeenCalledWith(
      expect.stringMatching(/REFILL metadata-resolution-skipped .*"id":"b".*"reason":"song-not-found".*"code":70/),
    );
    expect(logRadioInfinite).toHaveBeenCalledWith(
      expect.stringMatching(/REFILL metadata-resolved .*"requestedCount":3.*"resolvedCount":2.*"skippedCount":1/),
    );
  },
);

test('skips multiple unavailable recommendations in the same batch', async () => {
  globalThis.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ song_ids: ['a', 'b', 'c', 'd'] }),
  })) as unknown as typeof fetch;

  mockGetSong.mockImplementation(async ({ id }: { id: string }) =>
    id === 'a' || id === 'c'
      ? { status: 'failed', error: { code: 70 } }
      : { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) },
  );

  await expect(refillRadioInfinite()).resolves.toBe(2);
  expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id))
    .toEqual(['b', 'd']);
});

test('returns zero when every recommendation is unavailable', async () => {
  const before = radioInfiniteSeedSession.getSnapshot();

  mockGetSong.mockResolvedValue({
    status: 'failed',
    error: { code: 70, message: 'Song not found' },
  });

  await expect(refillRadioInfinite()).resolves.toBe(0);
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
  expect(mockQueue).toHaveLength(2);
  expect(radioInfiniteSeedSession.getSnapshot()).toEqual(before);

  expect(logRadioInfinite).toHaveBeenCalledWith(
    expect.stringMatching(/REFILL metadata-resolved .*"requestedCount":2.*"resolvedCount":0.*"skippedCount":2/),
  );
  expect(logRadioInfinite).toHaveBeenCalledWith(
    expect.stringMatching(/REFILL finished .*"outcome":"all-unavailable".*"phase":"metadata-resolution".*"appendedCount":0/),
  );
});

test.each([0, 40, 50, 999])(
  'aborts the batch on protocol error %s',
  async (code) => {
    mockGetSong.mockImplementation(async ({ id }: { id: string }) =>
      id === 'b'
        ? { status: 'failed', error: { code, message: 'private-server-error' } }
        : { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) },
    );

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Could not resolve recommended song b',
    );
    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(2);

    expect(logRadioInfinite).toHaveBeenCalledWith(
      expect.stringMatching(/REFILL metadata-resolution-failed .*"reason":"protocol-error"/),
    );
    expect((logRadioInfinite as jest.Mock).mock.calls.flat().join(' '))
      .not.toContain('private-server-error');
  },
);

test('does not treat a string error code as confirmed unavailability', async () => {
  mockGetSong.mockResolvedValue({
    status: 'failed',
    error: { code: '70' },
  });

  await expect(refillRadioInfinite()).rejects.toThrow(
    'Could not resolve recommended song',
  );
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
});

test('a thrown metadata request error remains fatal', async () => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => {
    if (id === 'b') throw new Error('private-transport-error');
    return { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) };
  });

  await expect(refillRadioInfinite()).rejects.toThrow('private-transport-error');
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
  expect(mockQueue).toHaveLength(2);

  expect(logRadioInfinite).toHaveBeenCalledWith(
    expect.stringMatching(/REFILL metadata-resolution-failed .*"id":"b".*"reason":"request-failed"/),
  );
  expect((logRadioInfinite as jest.Mock).mock.calls.flat().join(' '))
    .not.toContain('private-transport-error');
});

test.each(['missing', 'mismatched', 'unknown-status'])(
  'rejects an invalid song response: %s',
  async (kind) => {
    mockGetSong.mockImplementation(async ({ id }: { id: string }) => {
      if (id !== 'b') {
        return { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) };
      }

      return {
        status: kind === 'unknown-status' ? 'unexpected' : 'ok',
        song: kind === 'missing'
          ? undefined
          : song(kind === 'mismatched' ? 'wrong-id' : id, 'Artist B', 'Title B'),
      };
    });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Could not resolve recommended song b',
    );
    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(2);
  },
);

test('still applies musical filtering after skipping unavailable candidates', async () => {
  globalThis.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ song_ids: ['a', 'b', 'c'] }),
  })) as unknown as typeof fetch;

  mockGetSong.mockImplementation(async ({ id }: { id: string }) => {
    if (id === 'a') return { status: 'failed', error: { code: 70 } };
    if (id === 'b') return { status: 'ok', song: song(id, 'Seed A', 'First') };
    return { status: 'ok', song: song(id, 'New Artist', 'New Song') };
  });

  await expect(refillRadioInfinite()).resolves.toBe(1);
  expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id))
    .toEqual(['c']);
});

test('discards an entirely unavailable batch if its queue context changed', async () => {
  mockGetSong.mockImplementation(async () => {
    mockQueue = [...mockQueue];
    return { status: 'failed', error: { code: 70 } };
  });

  await expect(refillRadioInfinite()).rejects.toThrow(
    'Playback queue or session changed',
  );
  expect(mockAppendRecommendations).not.toHaveBeenCalled();

  expect(logRadioInfinite).toHaveBeenCalledWith(
    expect.stringMatching(/REFILL finished .*"outcome":"stale-context"/),
  );
});

test('a failed getSong aborts the batch without modifying the queue', async () => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
    status: id === 'b' ? 'failed' : 'ok',
    song: id === 'b' ? undefined : song(id, `Artist ${id}`, `Title ${id}`),
  }));
  await expect(refillRadioInfinite()).rejects.toThrow('Could not resolve recommended song b');
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
  expect(mockQueue).toHaveLength(2);
});

test('discards recommendations if the queue changes while resolving', async () => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => {
    mockQueue = [...mockQueue];
    return { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) };
  });
  await expect(refillRadioInfinite()).rejects.toThrow('Playback queue or session changed');
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
});

test.each(['mode', 'offline'] as const)('discards if %s changes during resolution', async (change) => {
  mockGetSong.mockImplementation(async ({ id }: { id: string }) => {
    if (change === 'mode') mockMode = 'all';
    else mockOffline = true;
    return { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) };
  });
  await expect(refillRadioInfinite()).rejects.toThrow('Playback queue or session changed');
  expect(mockAppendRecommendations).not.toHaveBeenCalled();
});

test('discards old session after Radio → Off → Radio and refills the new session', async () => {
  let releaseFirst!: () => void;
  const firstPending = new Promise<void>(resolve => { releaseFirst = resolve; });
  let calls = 0;
  globalThis.fetch = jest.fn(async () => {
    calls += 1;
    if (calls === 1) await firstPending;
    return { ok: true, json: async () => ({ song_ids: calls === 1 ? ['stale'] : ['fresh'] }) };
  }) as unknown as typeof fetch;

  const oldRequest = refillRadioInfinite();
  await waitForBridgeRequest();

  // The actual store increments on every *different* repeat mode, even if
  // the mode has returned to Radio by the time the network response arrives.
  mockMode = 'off';
  mockGeneration += 1;
  mockMode = 'radio';
  mockGeneration += 1;
  releaseFirst();

  await expect(oldRequest).rejects.toThrow('Playback queue or session changed');
  // finally() triggers a fresh, best-effort refill after releasing inFlight.
  for (let i = 0; i < 10 && mockQueue.length === 2; i += 1) {
    await new Promise<void>(resolve => setImmediate(resolve));
  }
  expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  expect(mockQueue.map(s => s.id)).toEqual(['q1', 'q2', 'fresh']);
  expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
});

test('same repeat generation permits ordinary refill', async () => {
  await expect(refillRadioInfinite()).resolves.toBe(2);
  expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
});

test('serialises concurrent refills', async () => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  globalThis.fetch = jest.fn(async () => {
    await pending;
    return { ok: true, json: async () => ({ song_ids: ['a', 'b'] }) };
  }) as unknown as typeof fetch;
  const first = refillRadioInfinite();
  await expect(refillRadioInfinite()).resolves.toBe(0);
  release();
  await expect(first).resolves.toBe(2);
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
});

describe('configurable duration policy integration (#95)', () => {
  test('applies configured duration boundaries before appending', async () => {
    mockMinDuration = 120;
    mockMaxDuration = 360;

    const durations: Record<string, number> = {
      short: 119,
      minimum: 120,
      maximum: 360,
      long: 361,
    };

    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        song_ids: ['short', 'minimum', 'maximum', 'long'],
      }),
    })) as unknown as typeof fetch;

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: durations[id],
      },
    }));

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0][0].map((s: Child) => s.id))
      .toEqual(['minimum', 'maximum']);
  });

  test('supports unrestricted duration settings', async () => {
    mockMinDuration = 0;
    mockMaxDuration = null;

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'a' ? 15 : 5400,
      },
    }));

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(mockQueue.map(s => s.id))
      .toEqual(['q1', 'q2', 'a', 'b']);
  });

  test('uses updated duration settings during an in-flight refill', async () => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => {
      release = resolve;
    });

    globalThis.fetch = jest.fn(async () => {
      await pending;
      return {
        ok: true,
        json: async () => ({ song_ids: ['a', 'b'] }),
      };
    }) as unknown as typeof fetch;

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'a' ? 60 : 180,
      },
    }));

    const request = refillRadioInfinite();

    // Change the policy while the recommendation request is pending.
    mockMinDuration = 30;
    mockMaxDuration = 120;

    release();

    await expect(request).resolves.toBe(1);

    expect(mockQueue.map(s => s.id))
      .toEqual(['q1', 'q2', 'a']);
  });

  test('does not remove existing tracks outside the configured limits', async () => {
    mockMinDuration = 240;
    mockMaxDuration = 360;

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: 300,
      },
    }));

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(mockQueue.map(s => s.id))
      .toEqual(['q1', 'q2', 'a', 'b']);

    expect(mockQueue[0].duration).toBe(180);
    expect(mockQueue[1].duration).toBe(180);
  });
});

describe('Primary seed request construction', () => {
  test('uses the Primary and the last two queued tracks', async () => {
    mockQueue = [
      song('primary', 'Artist P', 'Primary'),
      song('current', 'Artist C', 'Current'),
      song('tail1', 'Artist T1', 'Tail 1'),
      song('tail2', 'Artist T2', 'Tail 2'),
    ];
    mockIndex = 1;

    radioInfiniteSeedSession.restore({
      primarySeedId: 'primary',
      remainingRefills: 3,
    });

    await expect(refillRadioInfinite()).resolves.toBe(2);

    const body = JSON.parse(
      (globalThis.fetch as jest.Mock).mock.calls[0][1].body,
    );

    expect(body.seed_ids).toEqual(['primary', 'tail1', 'tail2']);
  });

  test('retains a Primary that is no longer present in the queue', async () => {
    radioInfiniteSeedSession.restore({
      primarySeedId: 'removed-primary',
      remainingRefills: 2,
    });

    await expect(refillRadioInfinite()).resolves.toBe(2);

    const body = JSON.parse(
      (globalThis.fetch as jest.Mock).mock.calls[0][1].body,
    );

    expect(body.seed_ids).toEqual(['removed-primary', 'q1', 'q2']);
  });

  test('deduplicates the Primary against the queue tail', async () => {
    radioInfiniteSeedSession.restore({
      primarySeedId: 'q1',
      remainingRefills: 2,
    });

    await expect(refillRadioInfinite()).resolves.toBe(2);

    const body = JSON.parse(
      (globalThis.fetch as jest.Mock).mock.calls[0][1].body,
    );

    expect(body.seed_ids).toEqual(['q1', 'q2']);
  });

  test('supports a single-track queue', async () => {
    mockQueue = [song('q1', 'Seed A', 'First')];
    mockIndex = 0;

    radioInfiniteSeedSession.restore({
      primarySeedId: 'q1',
      remainingRefills: 3,
    });

    await expect(refillRadioInfinite()).resolves.toBe(2);

    const body = JSON.parse(
      (globalThis.fetch as jest.Mock).mock.calls[0][1].body,
    );

    expect(body.seed_ids).toEqual(['q1']);
  });

  test('does not request recommendations without a Primary', async () => {
    radioInfiniteSeedSession.clear();

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).not.toHaveBeenCalled();
  });

  test('preserves the existing replenishment threshold', async () => {
    mockQueue = Array.from({ length: 5 }, (_, i) =>
      song(`q${i}`, `Artist ${i}`, `Title ${i}`),
    );
    mockIndex = 0;

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(globalThis.fetch).not.toHaveBeenCalled();

    mockIndex = 1;

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);

    const bodies = (globalThis.fetch as jest.Mock).mock.calls
      .map(([, options]) => JSON.parse(options.body));

    expect(bodies.map(body => body.seed_ids)).toEqual([
      ['q2', 'q3', 'q4'],
      ['q2', 'q1'],
    ]);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  });
});

describe('Radio Infinite request context protection', () => {
  const dispatcher = require('../radioInfiniteDispatcher');

  test('suppresses requests during a queue mutation', async () => {
    dispatcher.beginRadioQueueMutation();

    try {
      await expect(refillRadioInfinite()).resolves.toBe(0);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    } finally {
      dispatcher.endRadioQueueMutation();
    }
  });

  test('suppresses requests while the native queue is uncertain', async () => {
    dispatcher.markRadioQueueUncertain();

    try {
      await expect(refillRadioInfinite()).resolves.toBe(0);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    } finally {
      dispatcher.markRadioQueueSynchronized();
    }
  });

  test('discards a stale request even when the queue reference is unchanged', async () => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => {
      release = resolve;
    });

    globalThis.fetch = jest.fn(async () => {
      await pending;
      return {
        ok: true,
        json: async () => ({ song_ids: ['stale'] }),
      };
    }) as unknown as typeof fetch;

    const request = refillRadioInfinite();
    await waitForBridgeRequest();

    dispatcher.beginRadioQueueMutation();

    try {
      release();

      await expect(request).rejects.toThrow(
        'Playback queue or session changed',
      );

      expect(mockAppendRecommendations).not.toHaveBeenCalled();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    } finally {
      dispatcher.endRadioQueueMutation();
    }
  });

  test('reassesses after an outstanding request is superseded by a completed mutation', async () => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => {
      release = resolve;
    });

    (globalThis.fetch as jest.Mock)
      .mockImplementationOnce(async () => {
        await pending;
        return {
          ok: true,
          json: async () => ({ song_ids: ['stale'] }),
        };
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ song_ids: ['fresh'] }),
      });

    const request = refillRadioInfinite();
    await waitForBridgeRequest();

    dispatcher.beginRadioQueueMutation();
    dispatcher.endRadioQueueMutation();

    release();

    await expect(request).rejects.toThrow(
      'Playback queue or session changed',
    );

    for (let i = 0; i < 10 && mockQueue.length === 2; i += 1) {
      await new Promise<void>(resolve => setImmediate(resolve));
    }

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockQueue.map(track => track.id))
      .toEqual(['q1', 'q2', 'fresh']);
  });

  test('does not retry a failed bridge request against unchanged context', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 503,
    });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Radio bridge returned HTTP 503',
    );

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations).not.toHaveBeenCalled();
  });

  test('does not retry when all recommendations are already queued', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ song_ids: ['q1', 'q2'] }),
    });

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations).not.toHaveBeenCalled();
  });

  test('does not retry immediately after a successful underfilled batch', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ song_ids: ['a'] }),
    });

    await expect(refillRadioInfinite()).resolves.toBe(1);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  });
});

function readRefillDiagnosticEvents(event: string) {
  const prefix = `REFILL ${event} `;

  return (logRadioInfinite as jest.Mock).mock.calls
    .map(([line]: [string]) => line)
    .filter((line: string) => line.startsWith(prefix))
    .map((line: string) => JSON.parse(line.slice(prefix.length)));
}

function expectEscalationReason(
  reason:
    | 'minimum-reached'
    | 'stages-exhausted'
    | 'recoverable-bridge-failure'
    | null,
): void {
  const started = readRefillDiagnosticEvents('started');
  const finished = readRefillDiagnosticEvents('finished');

  expect(started).toHaveLength(1);
  expect(finished).toHaveLength(1);

  expect(finished[0]).toMatchObject({
    refillId: started[0].refillId,
    escalationReason: reason,
  });
}

function expectAccumulatedDurationRejection(): void {
  const [started] = readRefillDiagnosticEvents('started');

  expect(
    readRefillDiagnosticEvents('accumulated-candidate-rejected'),
  ).toEqual([
    expect.objectContaining({
      refillId: started.refillId,
      id: 'a',
      artist: 'Artist a',
      title: 'Title a',
      duration: 100,
      reason: 'duration',
      minDuration: 120,
      maxDuration: 480,
    }),
  ]);
}

describe('Radio Infinite refill diagnostics', () => {
  function events(event: string) {
    const prefix = `REFILL ${event} `;
    return (logRadioInfinite as jest.Mock).mock.calls
      .map(([line]: [string]) => line)
      .filter((line: string) => line.startsWith(prefix))
      .map((line: string) => JSON.parse(line.slice(prefix.length)));
  }

  test('correlates request, filtering, append and final outcome', async () => {
    await expect(refillRadioInfinite()).resolves.toBe(2);

    const [started] = events('started');
    expect(started.seedIds).toEqual(['q2', 'q1']);
    expect(started.seed.remainingRefills).toBe(3);

    expect(events('bridge-received')[0]).toMatchObject({
      refillId: started.refillId,
      count: 2,
      ids: ['a', 'b'],
    });

    expect(events('filtered')[0]).toMatchObject({
      refillId: started.refillId,
      acceptedCount: 2,
      rejectedCount: 0,
      unexaminedCount: 0,
    });

    expect(mockAppendRecommendations.mock.calls[0][3])
      .toBe(started.refillId);

    expect(events('finished')[0]).toMatchObject({
      refillId: started.refillId,
      outcome: 'appended',
      appendedCount: 2,
      escalationReason: 'stages-exhausted',
    });
  });

  test('records prefiltering and metadata rejection separately', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ song_ids: ['q1', 'a', 'a', 'b'] }),
    });

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'a' ? 30 : 180,
      },
    }));

    await expect(refillRadioInfinite()).resolves.toBe(1);

    expect(events('prefiltered')[0]).toMatchObject({
      duplicateBridgeCount: 1,
      alreadyQueuedIds: ['q1'],
      remainingIds: ['a', 'b'],
    });

    expect(events('candidate-rejected')[0]).toMatchObject({
      id: 'a',
      reason: 'duration',
      duration: 30,
    });

    expect(events('filtered')[0]).toMatchObject({
      rejectedCount: 1,
      acceptedCount: 1,
      unexaminedCount: 0,
    });
  });

  test('distinguishes the cap from rejected recommendations', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        song_ids: Array.from({ length: 20 }, (_, i) => `candidate-${i}`),
      }),
    });

    await expect(refillRadioInfinite()).resolves.toBe(10);

    expect(events('filtered')[0]).toMatchObject({
      resolvedCount: 20,
      acceptedCount: 10,
      rejectedCount: 0,
      unexaminedCount: 10,
    });
  });

  test('records HTTP failure without exposing authentication', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 503,
    });

    await expect(refillRadioInfinite()).rejects.toThrow('HTTP 503');

    expect(events('bridge-http-error')[0].status).toBe(503);
    expect(events('finished')[0]).toMatchObject({
      outcome: 'failed',
      phase: 'bridge-request',
      appendedCount: 0,
      escalationReason: null,
    });

    const output = JSON.stringify((logRadioInfinite as jest.Mock).mock.calls);
    for (const secret of ['tester', 'secret', 'test-token', 'music.example.test']) {
      expect(output).not.toContain(secret);
    }
  });

  test('records metadata resolution failure without raw errors', async () => {
    mockGetSong.mockResolvedValueOnce({
      status: 'failed',
      song: undefined,
    });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Could not resolve recommended song a',
    );

    expect(events('metadata-resolution-failed')[0]).toMatchObject({
      id: 'a',
    });

    expect(events('finished')[0]).toMatchObject({
      outcome: 'failed',
      phase: 'metadata-resolution',
      appendedCount: 0,
      escalationReason: null,
    });
  });

  test('records an empty bridge response', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ song_ids: [] }),
    });

    await expect(refillRadioInfinite()).resolves.toBe(0);
    expect(events('finished')[0]).toMatchObject({
      outcome: 'empty-response',
      appendedCount: 0,
      escalationReason: 'stages-exhausted',
    });
  });

  test('records zero actual additions without claiming success', async () => {
    mockAppendRecommendations.mockResolvedValueOnce([]);

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(events('finished')[0]).toMatchObject({
      outcome: 'nothing-appended',
      appendedCount: 0,
      escalationReason: 'stages-exhausted',
    });
  });
});


describe('Progressive fallback orchestration (#088)', () => {
  function recommendationResponse(ids: string[]) {
    return {
      ok: true,
      json: async () => ({ song_ids: ids }),
    };
  }

  function requestedSeeds(): string[][] {
    return (globalThis.fetch as jest.Mock).mock.calls
      .map(([, options]) => JSON.parse(options.body).seed_ids);
  }

  function appendedIds(): string[] {
    return mockAppendRecommendations.mock.calls[0][0]
      .map((track: Child) => track.id);
  }

  function useLongerQueue(): void {
    mockQueue = Array.from({ length: 5 }, (_, i) =>
      song(`q${i}`, `Queue Artist ${i}`, `Queue Title ${i}`),
    );
    mockIndex = 4;
  }

  test('stops after Stage 1 when the minimum is reached', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      recommendationResponse(['a', 'b', 'c', 'd', 'e']),
    );

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(mockGetRandomSongs).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b', 'c', 'd', 'e']);

    expectEscalationReason('minimum-reached');
    expect(readRefillDiagnosticEvents(
      'accumulated-candidate-rejected',
    )).toEqual([]);
  });

  test('accumulates recommendations across Stages 1 and 2', async () => {
    useLongerQueue();

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockResolvedValueOnce(recommendationResponse(['c', 'd', 'e']));

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(requestedSeeds()).toEqual([
      ['q2', 'q3', 'q4'],
      ['q2', 'q1'],
    ]);

    expect(mockGetRandomSongs).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b', 'c', 'd', 'e']);

    expectEscalationReason('minimum-reached');
    expect(readRefillDiagnosticEvents(
      'accumulated-candidate-rejected',
    )).toEqual([]);
  });

  test('skips Stage 2 for a single-track queue', async () => {
    mockQueue = [song('q2', 'Primary Artist', 'Primary Song')];
    mockIndex = 0;

    mockGetRandomSongs.mockResolvedValueOnce([
      song('r1', 'Random A', 'Random A'),
      song('r2', 'Random B', 'Random B'),
    ]);

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockResolvedValueOnce(recommendationResponse(['c', 'd', 'e']));

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(requestedSeeds()).toEqual([
      ['q2'],
      ['q2', 'r1', 'r2'],
    ]);

    expect(mockGetRandomSongs).toHaveBeenCalledTimes(1);
    expect(mockGetRandomSongs).toHaveBeenCalledWith(10);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b', 'c', 'd', 'e']);

    expectEscalationReason('minimum-reached');
    expect(readRefillDiagnosticEvents(
      'accumulated-candidate-rejected',
    )).toEqual([]);
  });

  test('progresses through all four stages when necessary', async () => {
    useLongerQueue();

    mockGetRandomSongs
      .mockResolvedValueOnce([
        song('r1', 'Random A', 'Random A'),
        song('r2', 'Random B', 'Random B'),
      ])
      .mockResolvedValueOnce([
        song('r1', 'Random A', 'Random A'),
        song('r2', 'Random B', 'Random B'),
        song('r3', 'Random C', 'Random C'),
        song('r4', 'Random D', 'Random D'),
      ]);

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse(['c']))
      .mockResolvedValueOnce(recommendationResponse(['d', 'e']));

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(requestedSeeds()).toEqual([
      ['q2', 'q3', 'q4'],
      ['q2', 'q1'],
      ['q2', 'r1', 'r2'],
      ['q4', 'r3', 'r4'],
    ]);

    const requestedCounts = (globalThis.fetch as jest.Mock)
      .mock.calls.map(([, options]) => JSON.parse(options.body).count);

    expect(requestedCounts).toEqual([20, 20, 20, 20]);

    expect(mockGetRandomSongs).toHaveBeenCalledTimes(2);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b', 'c', 'd', 'e']);

    expectEscalationReason('minimum-reached');
    expect(readRefillDiagnosticEvents(
      'accumulated-candidate-rejected',
    )).toEqual([]);
  });

  test('retains partial success when all four stages are exhausted', async () => {
    useLongerQueue();

    mockGetRandomSongs
      .mockResolvedValueOnce([
        song('r1', 'Random A', 'Random A'),
        song('r2', 'Random B', 'Random B'),
      ])
      .mockResolvedValueOnce([
        song('r3', 'Random C', 'Random C'),
        song('r4', 'Random D', 'Random D'),
      ]);

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse([]))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse([]));

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(globalThis.fetch).toHaveBeenCalledTimes(4);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b']);

    expectEscalationReason('stages-exhausted');
  });

  test('enforces the target across accumulated batches', async () => {
    useLongerQueue();

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(
        recommendationResponse(['a', 'b', 'c', 'd']),
      )
      .mockResolvedValueOnce(
        recommendationResponse(
          Array.from({ length: 20 }, (_, i) => `extra-${i}`),
        ),
      );

    await expect(refillRadioInfinite()).resolves.toBe(10);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual([
      'a', 'b', 'c', 'd',
      'extra-0', 'extra-1', 'extra-2',
      'extra-3', 'extra-4', 'extra-5',
    ]);
  });

  test('deduplicates recommendations across fallback stages', async () => {
    useLongerQueue();

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockResolvedValueOnce(
        recommendationResponse(['a', 'b', 'c', 'd', 'e']),
      );

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(mockGetSong.mock.calls.map(([arg]) => arg.id))
      .toEqual(['a', 'b', 'c', 'd', 'e']);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('revalidates accumulated tracks when duration preferences change', async () => {
    useLongerQueue();

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'a' ? 100 : 180,
      },
    }));

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockImplementationOnce(async () => {
        mockMinDuration = 120;
        return recommendationResponse(['c', 'd', 'e', 'f']);
      });

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(appendedIds()).toEqual(['b', 'c', 'd', 'e', 'f']);

    expectAccumulatedDurationRejection();
    expectEscalationReason('minimum-reached');
  });

  test('discards accumulated recommendations if context changes during fallback', async () => {
    useLongerQueue();
    const originalQueue = [...mockQueue];

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockImplementationOnce(async () => {
        mockQueue = [...mockQueue];
        return recommendationResponse(['c', 'd', 'e']);
      });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Playback queue or session changed',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toEqual(originalQueue);

    expectEscalationReason(null);
  });

  test('does not dispatch a bridge request for an already superseded context', async () => {
    const request = refillRadioInfinite();

    mockMode = 'off';
    mockGeneration += 1;

    await expect(request).rejects.toThrow(
      'Playback queue or session changed',
    );

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).not.toHaveBeenCalled();

    expectEscalationReason(null);
  });
});


describe('Progressive fallback failure recovery (#088)', () => {
  function recommendationResponse(ids: string[]) {
    return {
      ok: true,
      json: async () => ({ song_ids: ids }),
    };
  }

  beforeEach(() => {
    mockQueue = Array.from({ length: 5 }, (_, i) =>
      song(`q${i}`, `Queue Artist ${i}`, `Queue Title ${i}`),
    );
    mockIndex = 4;
  });

  test.each([500, 502, 503, 504])(
    'retains earlier recommendations after HTTP %s',
    async (status) => {
      (globalThis.fetch as jest.Mock)
        .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
        .mockResolvedValueOnce({ ok: false, status });

      await expect(refillRadioInfinite()).resolves.toBe(2);

      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(mockGetRandomSongs).not.toHaveBeenCalled();
      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

      expect(mockAppendRecommendations.mock.calls[0][0]
        .map((track: Child) => track.id))
        .toEqual(['a', 'b']);

      expect(logRadioInfinite).toHaveBeenCalledWith(
        expect.stringMatching(
          /REFILL escalation-stopped .*"stage":2.*"reason":"recoverable-bridge-failure".*"accumulatedCount":2/,
        ),
      );

      expectEscalationReason('recoverable-bridge-failure');
    },
  );

  test('retains earlier recommendations after a transport failure', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockRejectedValueOnce(new Error('private-transport-error'));

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(mockGetRandomSongs).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

    expect(mockQueue.slice(-2).map(track => track.id))
      .toEqual(['a', 'b']);

    expect((logRadioInfinite as jest.Mock).mock.calls.flat().join(' '))
      .not.toContain('private-transport-error');

    expectEscalationReason('recoverable-bridge-failure');
  });

  test('propagates transport failure when nothing has accumulated', async () => {
    (globalThis.fetch as jest.Mock)
      .mockRejectedValueOnce(new Error('Network unavailable'));

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Radio bridge request failed',
    );

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(mockGetRandomSongs).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).not.toHaveBeenCalled();

    expectEscalationReason(null);
  });

  test.each([400, 401, 403, 429])(
    'does not recover from HTTP %s',
    async (status) => {
      (globalThis.fetch as jest.Mock)
        .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
        .mockResolvedValueOnce({ ok: false, status });

      await expect(refillRadioInfinite()).rejects.toThrow(
        `Radio bridge returned HTTP ${status}`,
      );

      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(mockGetRandomSongs).not.toHaveBeenCalled();
      expect(mockAppendRecommendations).not.toHaveBeenCalled();
      expect(mockQueue).toHaveLength(5);

      expectEscalationReason(null);
    },
  );

  test('does not recover from a later-stage metadata protocol failure', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockResolvedValueOnce(recommendationResponse(['c']));

    mockGetSong.mockImplementation(async ({ id }: { id: string }) =>
      id === 'c'
        ? { status: 'failed', error: { code: 40 } }
        : { status: 'ok', song: song(id, `Artist ${id}`, `Title ${id}`) },
    );

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Could not resolve recommended song c',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(5);

    expectEscalationReason(null);
  });

  test('does not recover from a malformed later-stage bridge response', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ song_ids: [123] }),
      });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Radio bridge returned an invalid song list',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(5);

    expectEscalationReason(null);
  });

  test('stale context takes precedence over recoverable HTTP failure', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockImplementationOnce(async () => {
        mockQueue = [...mockQueue];
        return { ok: false, status: 503 };
      });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Playback queue or session changed',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(5);

    expectEscalationReason(null);
  });

  test('revalidates accumulated tracks before recovering from failure', async () => {
    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'a' ? 100 : 180,
      },
    }));

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockImplementationOnce(async () => {
        mockMinDuration = 120;
        return { ok: false, status: 503 };
      });

    await expect(refillRadioInfinite()).resolves.toBe(1);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockQueue.slice(-1).map(track => track.id))
      .toEqual(['b']);

    expectAccumulatedDurationRejection();
    expectEscalationReason('recoverable-bridge-failure');
  });

  test('propagates failure if updated preferences invalidate all accumulated tracks', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a', 'b']))
      .mockImplementationOnce(async () => {
        mockMinDuration = 240;
        return { ok: false, status: 503 };
      });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Radio bridge returned HTTP 503',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
    expect(mockQueue).toHaveLength(5);

    expectEscalationReason(null);

    const rejected = readRefillDiagnosticEvents(
      'accumulated-candidate-rejected',
    );
    expect(rejected).toHaveLength(2);
    expect(rejected.map(event => event.id)).toEqual(['a', 'b']);
    for (const event of rejected) {
      expect(event).toMatchObject({
        reason: 'duration',
        minDuration: 240,
        maxDuration: 480,
      });
    }
  });
});


describe('Stage 4 primary replacement provenance (#088)', () => {
  function recommendationResponse(ids: string[]) {
    return {
      ok: true,
      json: async () => ({ song_ids: ids }),
    };
  }

  beforeEach(() => {
    mockQueue = Array.from({ length: 5 }, (_, i) =>
      song(`q${i}`, `Queue Artist ${i}`, `Queue Title ${i}`),
    );
    mockIndex = 4;

    mockGetRandomSongs
      .mockResolvedValueOnce([
        song('r1', 'Random A', 'Random A'),
        song('r2', 'Random B', 'Random B'),
      ])
      .mockResolvedValueOnce([
        song('r3', 'Random C', 'Random C'),
        song('r4', 'Random D', 'Random D'),
      ]);
  });

  function arrangeFourStages(stage4Ids: string[]): void {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse(['c']))
      .mockResolvedValueOnce(recommendationResponse(stage4Ids));
  }

  test('forwards replacement primary and Stage 4 provenance', async () => {
    arrangeFourStages(['d', 'e']);

    const previous = radioInfiniteSeedSession.getSnapshot();

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

    expect(mockAppendRecommendations.mock.calls[0][4]).toEqual({
      primarySeedId: 'q4',
      recommendationIds: ['d', 'e'],
    });

    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining({
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH',
      }));

    // The recommendation service must not mutate the seed itself.
    expect(radioInfiniteSeedSession.getSnapshot()).toEqual(previous);
  });

  test('does not propose replacement when Stage 4 contributes nothing', async () => {
    arrangeFourStages([]);

    await expect(refillRadioInfinite()).resolves.toBe(3);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0]).toHaveLength(6);
    expect(mockAppendRecommendations.mock.calls[0][4]).toBeUndefined();
    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining({
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH',
      }));
  });

  test('does not propose replacement when Stage 4 only returns duplicates', async () => {
    arrangeFourStages(['a', 'b', 'c']);

    await expect(refillRadioInfinite()).resolves.toBe(3);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0]).toHaveLength(6);
    expect(mockAppendRecommendations.mock.calls[0][4]).toBeUndefined();
    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining({
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH',
      }));
  });

  test('only forwards eligible Stage 4 recommendation IDs', async () => {
    arrangeFourStages(['d', 'e']);

    mockGetSong.mockImplementation(async ({ id }: { id: string }) => ({
      status: 'ok',
      song: {
        ...song(id, `Artist ${id}`, `Title ${id}`),
        duration: id === 'd' ? 30 : 180,
      },
    }));

    await expect(refillRadioInfinite()).resolves.toBe(4);

    expect(mockAppendRecommendations.mock.calls[0][4]).toEqual({
      primarySeedId: 'q4',
      recommendationIds: ['e'],
    });
  });

  test('does not propose replacement after a Stage 4 bridge failure', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse(['c']))
      .mockResolvedValueOnce({ ok: false, status: 503 });

    await expect(refillRadioInfinite()).resolves.toBe(3);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0]).toHaveLength(6);
    expect(mockAppendRecommendations.mock.calls[0][4]).toBeUndefined();
    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining({
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH',
      }));
  });

  test('does not reset the primary when Stage 4 uses the same track', async () => {
    mockQueue = [song('q2', 'Primary Artist', 'Primary Song')];
    mockIndex = 0;

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse(['c', 'd', 'e']));

    await expect(refillRadioInfinite()).resolves.toBe(5);

    expect(globalThis.fetch).toHaveBeenCalledTimes(3);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0]).toHaveLength(6);
    expect(mockAppendRecommendations.mock.calls[0][4]).toBeUndefined();
    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining({
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH',
      }));
  });

  test('does not forward a replacement after context invalidation', async () => {
    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(recommendationResponse(['a']))
      .mockResolvedValueOnce(recommendationResponse(['b']))
      .mockResolvedValueOnce(recommendationResponse(['c']))
      .mockImplementationOnce(async () => {
        mockQueue = [...mockQueue];
        return recommendationResponse(['d', 'e']);
      });

    await expect(refillRadioInfinite()).rejects.toThrow(
      'Playback queue or session changed',
    );

    expect(mockAppendRecommendations).not.toHaveBeenCalled();
  });
});


describe('Progression style policies (#088)', () => {
  const styles: Array<[
    RadioInfiniteProgressionStyle,
    number,
    number,
    number,
  ]> = [
    ['spontaneous', 3, 3, 8],
    ['adventurous', 5, 3, 10],
    ['balanced', 10, 5, 20],
    ['considered', 15, 10, 30],
    ['user-defined', 10, 5, 20],
  ];

  function candidateIds(prefix: string, count: number): string[] {
    return Array.from(
      { length: count },
      (_, index) => `${prefix}-${index}`,
    );
  }

  function response(ids: string[]) {
    return {
      ok: true,
      json: async () => ({ song_ids: ids }),
    };
  }

  function requestedCounts(): number[] {
    return (globalThis.fetch as jest.Mock).mock.calls
      .map(([, options]) => JSON.parse(options.body).count);
  }

  function useLongerQueue(): void {
    mockQueue = Array.from({ length: 5 }, (_, index) =>
      song(
        `q${index}`,
        `Queue Artist ${index}`,
        `Queue Title ${index}`,
      ),
    );
    mockIndex = 4;
  }

  afterEach(() => {
    setRadioInfiniteProgressionStyle('balanced');
  });

  test('defaults to Balanced on module initialisation', () => {
    jest.isolateModules(() => {
      const policy = require('../radioInfinitePolicy');

      expect(
        policy.getRadioInfiniteProgressionStyle(),
      ).toBe('balanced');
    });
  });

  test.each(styles)(
    '%s selection preserves queue and Primary seed state',
    (style) => {
      const before = radioInfiniteSeedSession.getSnapshot();
      const queueBefore = mockQueue;

      setRadioInfiniteProgressionStyle(style);

      expect(getRadioInfiniteProgressionStyle()).toBe(style);
      expect(radioInfiniteSeedSession.getSnapshot()).toEqual(before);
      expect(mockQueue).toBe(queueBefore);
      expect(globalThis.fetch).not.toHaveBeenCalled();
      expect(mockAppendRecommendations).not.toHaveBeenCalled();
    },
  );

  test.each(styles)(
    '%s requests its configured count and respects its target',
    async (style, target, minimum, requestSize) => {
      setRadioInfiniteProgressionStyle(style);

      (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
        response(candidateIds('candidate', requestSize)),
      );

      await expect(refillRadioInfinite()).resolves.toBe(target);

      expect(requestedCounts()).toEqual([requestSize]);
      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
      expect(mockAppendRecommendations.mock.calls[0][0])
        .toHaveLength(target);

      const started = (logRadioInfinite as jest.Mock).mock.calls
        .map(([message]) => message as string)
        .find(message => message.startsWith('REFILL started '));

      expect(started).toBeDefined();

      expect(JSON.parse(started!.slice('REFILL started '.length)))
        .toEqual(expect.objectContaining({
          progressionStyle: style,
          target,
          minimum,
          requestSize,
        }));
    },
  );

  test.each(styles)(
    '%s stops escalation at its configured minimum',
    async (style, _target, minimum, requestSize) => {
      setRadioInfiniteProgressionStyle(style);
      useLongerQueue();

      (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
        response(candidateIds('first', minimum)),
      );

      await expect(refillRadioInfinite()).resolves.toBe(minimum);

      expect(requestedCounts()).toEqual([requestSize]);
      expect(mockGetRandomSongs).not.toHaveBeenCalled();
      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

      expectEscalationReason('minimum-reached');
    },
  );

  test.each(styles)(
    '%s escalates below its configured minimum',
    async (style, _target, minimum, requestSize) => {
      setRadioInfiniteProgressionStyle(style);
      useLongerQueue();

      (globalThis.fetch as jest.Mock)
        .mockResolvedValueOnce(
          response(candidateIds('first', minimum - 1)),
        )
        .mockResolvedValueOnce(
          response(['second-0']),
        );

      await expect(refillRadioInfinite()).resolves.toBe(minimum);

      expect(requestedCounts()).toEqual([
        requestSize,
        requestSize,
      ]);

      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
      expect(mockAppendRecommendations.mock.calls[0][0])
        .toHaveLength(minimum);
      expect(mockGetRandomSongs).not.toHaveBeenCalled();

      expectEscalationReason('minimum-reached');
    },
  );

  test('captures the policy before asynchronous authentication', async () => {
    setRadioInfiniteProgressionStyle('balanced');

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response(candidateIds('balanced', 20)),
    );

    const refill = refillRadioInfinite();

    // The refill has started but authentication has not completed.
    expect(globalThis.fetch).not.toHaveBeenCalled();

    setRadioInfiniteProgressionStyle('spontaneous');

    await expect(refill).resolves.toBe(10);

    expect(requestedCounts()).toEqual([20]);
    expect(getRadioInfiniteProgressionStyle()).toBe('spontaneous');
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  });

  test('retains the active policy across fallback and adopts the new style on the next refill', async () => {
    setRadioInfiniteProgressionStyle('balanced');
    useLongerQueue();

    const seedBefore = radioInfiniteSeedSession.getSnapshot();

    // Account for successful appends, as the real player service does.
    mockAppendRecommendations.mockImplementation(
      async (
        tracks: Child[],
        generation: number,
        _isContextCurrent: () => boolean,
        _refillId: string,
        replacement: Parameters<
          typeof radioInfiniteSeedSession.completeRefill
        >[2],
        lifespanPolicy: Parameters<
          typeof radioInfiniteSeedSession.completeRefill
        >[3],
      ) => {
        mockQueue = [...mockQueue, ...tracks];

        radioInfiniteSeedSession.completeRefill(
          generation,
          tracks.map(track => track.id),
          replacement,
          lifespanPolicy,
        );

        return tracks;
      },
    );

    (globalThis.fetch as jest.Mock)
      .mockImplementationOnce(async () => {
        setRadioInfiniteProgressionStyle('spontaneous');

        expect(radioInfiniteSeedSession.getSnapshot())
          .toEqual(seedBefore);

        return response(['first-0', 'first-1']);
      })
      .mockResolvedValueOnce(
        response(candidateIds('second', 20)),
      );

    await expect(refillRadioInfinite()).resolves.toBe(10);

    expect(requestedCounts()).toEqual([20, 20]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

    const seedAfterFirst = radioInfiniteSeedSession.getSnapshot();

    expect(seedAfterFirst).toEqual({
      seed: {
        primarySeedId: 'q2',
        remainingRefills: 2,
      },
      generation: seedBefore.generation,
    });

    // Simulate playback reaching the end of the replenished queue.
    mockIndex = mockQueue.length - 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response(candidateIds('third', 8)),
    );

    await expect(refillRadioInfinite()).resolves.toBe(3);

    expect(requestedCounts()).toEqual([20, 20, 8]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(2);

    expect(radioInfiniteSeedSession.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'q2',
        remainingRefills: 1,
      },
      generation: seedBefore.generation,
    });
  });
});


describe('Configurable refill policies (#088)', () => {
  const thresholds: Array<
    [RadioInfiniteProgressionStyle, number]
  > = [
    ['spontaneous', 1],
    ['adventurous', 2],
    ['balanced', 3],
    ['considered', 4],
    ['user-defined', 3],
  ];

  const customPolicy: RadioInfiniteRefillPolicy = {
    target: 4,
    minimum: 2,
    requestSize: 7,
    refillThreshold: 6,
    primarySeedBase: 4,
    primarySeedVarianceEnabled: true,
    primarySeedVarianceAmount: 1,
    primarySeedVarianceType: 'BOTH' as const,
  };

  function useQueueWithUpcoming(upcoming: number): void {
    mockQueue = Array.from(
      { length: upcoming + 5 },
      (_, index) =>
        song(
          `q${index}`,
          `Queue Artist ${index}`,
          `Queue Title ${index}`,
        ),
    );
    mockIndex = 4;
  }

  function response(prefix: string, count: number) {
    return {
      ok: true,
      json: async () => ({
        song_ids: Array.from(
          { length: count },
          (_, index) => `${prefix}-${index}`,
        ),
      }),
    };
  }

  function requestedCounts(): number[] {
    return (globalThis.fetch as jest.Mock).mock.calls
      .map(([, options]) => JSON.parse(options.body).count);
  }

  function refillEvents(event: string): Record<string, unknown>[] {
    const prefix = `REFILL ${event} `;

    return (logRadioInfinite as jest.Mock).mock.calls
      .map(([message]) => message as string)
      .filter(message => message.startsWith(prefix))
      .map(message => JSON.parse(message.slice(prefix.length)));
  }

  async function waitForCompletedRefills(
    expected: number,
  ): Promise<void> {
    for (let i = 0; i < 100; i += 1) {
      if (refillEvents('finished').length >= expected) {
        return;
      }

      await new Promise<void>(resolve => setImmediate(resolve));
    }

    throw new Error('Expected logical refill did not finish.');
  }

  afterEach(() => {
    resetAllRadioInfiniteRefillPolicies();
    setRadioInfiniteProgressionStyle('balanced');
  });

  test.each(thresholds)(
    '%s direct refill respects its factory threshold of %i',
    async (style, threshold) => {
      setRadioInfiniteProgressionStyle(style);
      useQueueWithUpcoming(threshold + 1);

      await expect(refillRadioInfinite()).resolves.toBe(0);

      expect(globalThis.fetch).not.toHaveBeenCalled();
      expect(mockAppendRecommendations).not.toHaveBeenCalled();

      // Advance playback by one track to reach the threshold.
      mockIndex += 1;

      (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
        response('candidate', 30),
      );

      expect(await refillRadioInfinite()).toBeGreaterThan(0);

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

      expect(refillEvents('started')).toEqual([
        expect.objectContaining({
          progressionStyle: style,
          refillThreshold: threshold,
          upcoming: threshold,
        }),
      ]);
    },
  );

  test.each(thresholds)(
    '%s automatic refill respects its factory threshold of %i',
    async (style, threshold) => {
      setRadioInfiniteProgressionStyle(style);
      useQueueWithUpcoming(threshold + 1);

      requestRadioInfiniteRefill();

      // Allow any incorrectly scheduled request to start.
      await new Promise<void>(resolve => setImmediate(resolve));

      expect(globalThis.fetch).not.toHaveBeenCalled();
      expect(refillEvents('started')).toHaveLength(0);

      mockIndex += 1;

      (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
        response('candidate', 30),
      );

      requestRadioInfiniteRefill();

      await waitForCompletedRefills(1);

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);

      expect(refillEvents('started')).toEqual([
        expect.objectContaining({
          progressionStyle: style,
          refillThreshold: threshold,
          upcoming: threshold,
        }),
      ]);
    },
  );

  test('honours all four effective User-defined policy values', async () => {
    setRadioInfiniteProgressionStyle('user-defined');
    setRadioInfiniteRefillPolicy('user-defined', customPolicy);

    useQueueWithUpcoming(7);

    await expect(refillRadioInfinite()).resolves.toBe(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();

    mockIndex += 1;

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(response('first', 1))
      .mockResolvedValueOnce(response('second', 7));

    await expect(refillRadioInfinite()).resolves.toBe(4);

    expect(requestedCounts()).toEqual([7, 7]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0][0])
      .toHaveLength(4);

    expect(refillEvents('started')).toEqual([
      expect.objectContaining({
        progressionStyle: 'user-defined',
        target: customPolicy.target,
        minimum: customPolicy.minimum,
        requestSize: customPolicy.requestSize,
        refillThreshold: customPolicy.refillThreshold,
        upcoming: 6,
      }),
    ]);
  });

  test('stops escalation at the overridden minimum', async () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);
    useQueueWithUpcoming(0);

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('candidate', 2),
    );

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(requestedCounts()).toEqual([7]);
    expect(mockGetRandomSongs).not.toHaveBeenCalled();
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  });

  test('automatic requests honour a custom threshold', async () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);
    useQueueWithUpcoming(7);

    requestRadioInfiniteRefill();

    await new Promise<void>(resolve => setImmediate(resolve));

    expect(globalThis.fetch).not.toHaveBeenCalled();

    mockIndex += 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('candidate', 7),
    );

    requestRadioInfiniteRefill();

    await waitForCompletedRefills(1);

    expect(requestedCounts()).toEqual([7]);
    expect(mockAppendRecommendations.mock.calls[0][0])
      .toHaveLength(4);
  });

  test('direct refill supports a zero threshold', async () => {
    setRadioInfiniteRefillPolicy('balanced', {
      ...customPolicy,
      refillThreshold: 0,
    });

    useQueueWithUpcoming(1);

    await expect(refillRadioInfinite()).resolves.toBe(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();

    mockIndex += 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('candidate', 7),
    );

    await expect(refillRadioInfinite()).resolves.toBe(4);

    expect(requestedCounts()).toEqual([7]);
  });

  test('automatic refill supports a zero threshold', async () => {
    setRadioInfiniteRefillPolicy('balanced', {
      ...customPolicy,
      refillThreshold: 0,
    });

    useQueueWithUpcoming(1);

    requestRadioInfiniteRefill();

    await new Promise<void>(resolve => setImmediate(resolve));

    expect(globalThis.fetch).not.toHaveBeenCalled();

    mockIndex += 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('candidate', 7),
    );

    requestRadioInfiniteRefill();

    await waitForCompletedRefills(1);

    expect(requestedCounts()).toEqual([7]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
  });

  test('retains a policy snapshot across fallback and adopts edits on the next refill', async () => {
    const initialPolicy: RadioInfiniteRefillPolicy = {
      ...customPolicy,
      primarySeedBase: 5,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 5,
      primarySeedVarianceType: 'HIGHER',
    };

    setRadioInfiniteRefillPolicy('balanced', initialPolicy);
    useQueueWithUpcoming(6);

    const updatedPolicy: RadioInfiniteRefillPolicy = {
      target: 2,
      minimum: 1,
      requestSize: 5,
      refillThreshold: 0,
      primarySeedBase: 2,
      primarySeedVarianceEnabled: false,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    };

    const seedBefore = radioInfiniteSeedSession.getSnapshot();

    (globalThis.fetch as jest.Mock)
      .mockImplementationOnce(async () => {
        setRadioInfiniteRefillPolicy('balanced', updatedPolicy);

        expect(radioInfiniteSeedSession.getSnapshot())
          .toEqual(seedBefore);

        return response('first', 1);
      })
      .mockResolvedValueOnce(response('second', 7));

    await expect(refillRadioInfinite()).resolves.toBe(4);

    expect(requestedCounts()).toEqual([7, 7]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(mockAppendRecommendations.mock.calls[0][5])
      .toEqual(expect.objectContaining(initialPolicy));

    expect(refillEvents('started')).toEqual([
      expect.objectContaining({
        target: customPolicy.target,
        minimum: customPolicy.minimum,
        requestSize: customPolicy.requestSize,
        refillThreshold: customPolicy.refillThreshold,
      }),
    ]);

    // The new threshold is zero, so one upcoming track is too many.
    mockIndex = mockQueue.length - 2;

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(requestedCounts()).toEqual([7, 7]);

    mockIndex += 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('third', 5),
    );

    await expect(refillRadioInfinite()).resolves.toBe(2);

    expect(requestedCounts()).toEqual([7, 7, 5]);

    expect(mockAppendRecommendations).toHaveBeenCalledTimes(2);
    expect(mockAppendRecommendations.mock.calls[1][5])
      .toEqual(expect.objectContaining(updatedPolicy));

    expect(refillEvents('started')).toEqual([
      expect.objectContaining({
        target: customPolicy.target,
        minimum: customPolicy.minimum,
        requestSize: customPolicy.requestSize,
        refillThreshold: customPolicy.refillThreshold,
      }),
      expect.objectContaining({
          target: updatedPolicy.target,
          minimum: updatedPolicy.minimum,
          requestSize: updatedPolicy.requestSize,
          refillThreshold: updatedPolicy.refillThreshold,
        }),
    ]);
  });

  test('uses factory defaults again after resetting an override', async () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);
    useQueueWithUpcoming(6);

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('first', 7),
    );

    await expect(refillRadioInfinite()).resolves.toBe(4);

    resetRadioInfiniteRefillPolicy('balanced');

    mockIndex = mockQueue.length - 5;

    await expect(refillRadioInfinite()).resolves.toBe(0);

    expect(requestedCounts()).toEqual([7]);

    mockIndex += 1;

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      response('second', 20),
    );

    await expect(refillRadioInfinite()).resolves.toBe(10);

    expect(requestedCounts()).toEqual([7, 20]);

    expect(refillEvents('started')).toEqual([
      expect.objectContaining({
        target: customPolicy.target,
        minimum: customPolicy.minimum,
        requestSize: customPolicy.requestSize,
        refillThreshold: customPolicy.refillThreshold,
      }),
      expect.objectContaining({
        target: 10,
        minimum: 5,
        requestSize: 20,
        refillThreshold: 3,
      }),
    ]);
  });

  test('does not repeatedly refill simply because the queue remains below threshold', async () => {
    setRadioInfiniteRefillPolicy('balanced', {
      target: 1,
      minimum: 1,
      requestSize: 8,
      refillThreshold: 15,
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    });

    useQueueWithUpcoming(0);

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(response('first', 8))
      .mockResolvedValueOnce(response('second', 8));

    // Model the real append's queue update and seed accounting.
    mockAppendRecommendations.mockImplementation(
      async (
        tracks: Child[],
        generation: number,
        _isContextCurrent: () => boolean,
        _refillId: string,
        replacement: Parameters<
          typeof radioInfiniteSeedSession.completeRefill
        >[2],
        lifespanPolicy: Parameters<
          typeof radioInfiniteSeedSession.completeRefill
        >[3],
      ) => {
        mockQueue = [...mockQueue, ...tracks];

        radioInfiniteSeedSession.completeRefill(
          generation,
          tracks.map(track => track.id),
          replacement,
          lifespanPolicy,
        );

        // Simulate a refill request arriving during the append.
        requestRadioInfiniteRefill();

        return tracks;
      },
    );

    const seedBefore = radioInfiniteSeedSession.getSnapshot();

    requestRadioInfiniteRefill();

    await waitForCompletedRefills(1);

    // Give any incorrectly scheduled follow-up request time to start.
    for (let i = 0; i < 5; i += 1) {
      await new Promise<void>(resolve => setImmediate(resolve));
    }

    expect(requestedCounts()).toEqual([8]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(1);
    expect(refillEvents('finished')).toHaveLength(1);
    expect(mockQueue.length - mockIndex - 1).toBe(1);

    expect(radioInfiniteSeedSession.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'q2',
        remainingRefills: 2,
      },
      generation: seedBefore.generation,
    });

    // A subsequent legitimate playback event may request another refill.
    mockIndex += 1;

    requestRadioInfiniteRefill();

    await waitForCompletedRefills(2);

    expect(requestedCounts()).toEqual([8, 8]);
    expect(mockAppendRecommendations).toHaveBeenCalledTimes(2);

    expect(radioInfiniteSeedSession.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'q2',
        remainingRefills: 1,
      },
      generation: seedBefore.generation,
    });
  });
});
