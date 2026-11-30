import type { RadioInfinitePrimaryReplacement } from './radioInfiniteSeed';
/** Issue #77: automatic Radio Infinite queue replenishment. */
import * as ExpoCrypto from 'expo-crypto';
import type { Child } from 'subsonic-api';

import { appendRadioInfiniteRecommendations } from './playerService';
import {
  canRefillRadioInfinite,
  getRadioQueueRevision,
} from './radioInfiniteDispatcher';
import {
  buildRadioInfiniteSeedIds,
  buildEarlierRadioInfiniteSeedIds,
  buildRandomRadioInfiniteSeedIds,
  radioInfiniteSeedSession,
} from './radioInfiniteSeed';
import { filterRadioInfiniteRecommendations } from './radioInfiniteFilter';
import {
  getRadioInfiniteProgressionStyle,
  getRadioInfiniteRefillPolicy,
} from './radioInfinitePolicy';
import { logRadioInfinite } from './radioInfiniteLogger';
import { getApi, getRandomSongs } from './subsonicService';
import { authStore } from '../store/authStore';
import { offlineModeStore } from '../store/offlineModeStore';
import { playbackSettingsStore } from '../store/playbackSettingsStore';
import { playerStore } from '../store/playerStore';

const ENDPOINT = 'https://radinf.sancti.fi/radio/recommendations';
let inFlight = false;
let refillSequence = 0;

const RANDOM_SEED_POOL_SIZE = 10;

/**
 * Issue #88: a bridge infrastructure failure may interrupt
 * escalation without invalidating earlier recommendations.
 */
class RecoverableRadioBridgeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RecoverableRadioBridgeError';
  }
}

/**
 * Issue #88: process one recommendation stage without modifying
 * playback state or advancing the Primary seed lifecycle.
 */
interface RadioInfiniteStageContext {
  readonly username: string;
  readonly token: string;
  readonly salt: string;
  readonly seedIds: readonly string[];
  readonly queue: readonly Child[];
  readonly maxAccepted: number;
  readonly requestSize: number;
  readonly api: NonNullable<ReturnType<typeof getApi>>;
  readonly isContextCurrent: () => boolean;
  readonly log: (event: string, details: Record<string, unknown>) => void;
  readonly setPhase: (phase: string) => void;
  readonly setOutcome: (outcome: string) => void;
}

async function processRadioInfiniteStage({
  username,
  token,
  salt,
  seedIds,
  queue,
  maxAccepted,
  requestSize,
  api,
  isContextCurrent,
  log,
  setPhase,
  setOutcome,
}: RadioInfiniteStageContext): Promise<Child[]> {
  setPhase('bridge-request');
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username,
      token,
      salt,
      seed_ids: seedIds,
      count: requestSize,
    }),
  }).catch(() => {
    log('bridge-transport-error', {});
    throw new RecoverableRadioBridgeError(
      'Radio bridge request failed.',
    );
  });

  if (!response.ok) {
    log('bridge-http-error', { status: response.status });

    const message = `Radio bridge returned HTTP ${response.status}.`;

    if (response.status >= 500 && response.status < 600) {
      throw new RecoverableRadioBridgeError(message);
    }

    throw new Error(message);
  }
  setPhase('bridge-response');
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== 'object' || !('song_ids' in payload) ||
      !Array.isArray(payload.song_ids) ||
      !payload.song_ids.every((id: unknown) => typeof id === 'string' && id.length > 0)) {
    throw new Error('Radio bridge returned an invalid song list.');
  }
  const ids = payload.song_ids as string[];
  log('bridge-received', { count: ids.length, ids });
  if (!ids.length) {
    setOutcome('empty-response');
    return [];
  }

  // Avoid adding recommendations already present in this queue, or repeated in this batch.
  const existingIds = new Set(queue.map((song) => song.id));
  const distinctIds = [...new Set(ids)];
  const uniqueIds = distinctIds.filter((id) => !existingIds.has(id));
  log('prefiltered', {
    duplicateBridgeCount: ids.length - distinctIds.length,
    alreadyQueuedIds: distinctIds.filter((id) => existingIds.has(id)),
    remainingIds: uniqueIds,
  });
  if (!uniqueIds.length) {
    setOutcome('all-prefiltered');
    return [];
  }

  setPhase('metadata-resolution');
  const resolutionResults = await Promise.all(uniqueIds.map(async (id) => {
    const result = await api.getSong({ id }).catch((error: unknown) => {
      log('metadata-resolution-failed', {
        id,
        reason: 'request-failed',
      });
      throw error;
    });

    if (result.status === 'failed' || result.status === 'fail') {
      const { error } = result as { error?: { code?: number } };
      const code = typeof error?.code === 'number' ? error.code : null;

      // Subsonic error 70 means the requested data was not found.
      // An obsolete recommendation must not invalidate the whole batch.
      if (code === 70) {
        log('metadata-resolution-skipped', {
          id,
          reason: 'song-not-found',
          code,
        });
        return null;
      }

      log('metadata-resolution-failed', {
        id,
        reason: 'protocol-error',
        code,
      });
      throw new Error(`Could not resolve recommended song ${id}.`);
    }

    if (result.status !== 'ok' || !result.song || result.song.id !== id) {
      log('metadata-resolution-failed', {
        id,
        reason: 'invalid-song-response',
      });
      throw new Error(`Could not resolve recommended song ${id}.`);
    }

    return result.song;
  }));

  const resolved = resolutionResults.filter((song) => song !== null);

  log('metadata-resolved', {
    requestedCount: uniqueIds.length,
    resolvedCount: resolved.length,
    skippedCount: uniqueIds.length - resolved.length,
  });

  if (!isContextCurrent()) {
    setOutcome('stale-context');
    throw new Error('Playback queue or session changed; recommendations discarded.');
  }

  if (!resolved.length) {
    setOutcome('all-unavailable');
    return [];
  }

  // IDs were cheaply deduplicated before getSong(); now apply the metadata
  // rules against the queue and within this batch, preserving bridge order.
  const { radioMinDuration, radioMaxDuration } =
    playbackSettingsStore.getState();

  setPhase('filtering');
  let rejectedCount = 0;
  const eligible = filterRadioInfiniteRecommendations(
    queue,
    resolved,
    {
      minDuration: radioMinDuration,
      maxDuration: radioMaxDuration,
    },
    (candidate, reason) => {
      rejectedCount += 1;
      log('candidate-rejected', {
        id: candidate.id,
        artist: candidate.artist,
        title: candidate.title,
        duration: candidate.duration,
        reason,
      });
    },
    maxAccepted,
  );
  log('filtered', {
    resolvedCount: resolved.length,
    rejectedCount,
    acceptedCount: eligible.length,
    unexaminedCount: resolved.length - rejectedCount - eligible.length,
    acceptedIds: eligible.map((track) => track.id),
    minDuration: radioMinDuration,
    maxDuration: radioMaxDuration,
  });
  if (!eligible.length) {
    setOutcome('all-filtered');
    return [];
  }

  return eligible;
}

export async function refillRadioInfinite(): Promise<number> {
  if (inFlight || !canRefillRadioInfinite()) return 0;
  if (playbackSettingsStore.getState().repeatMode !== 'radio') {
    throw new Error('Select Radio Infinite repeat mode first.');
  }
  if (offlineModeStore.getState().offlineMode) throw new Error('Offline mode is enabled.');

  const auth = authStore.getState();
  if (!auth.isLoggedIn || !auth.username || !auth.password) throw new Error('Not logged in.');
  if (auth.legacyAuth) throw new Error('Radio Infinite requires salted-token authentication.');

  const state = playerStore.getState();
  const originalQueue = state.queue;
  const index = state.currentTrackIndex;
  if (!originalQueue.length || index == null || index < 0 || index >= originalQueue.length) return 0;
  // Capture one progression policy for the entire logical refill.
  // Style and policy changes apply to the next refill.
  const progressionStyle = getRadioInfiniteProgressionStyle();
  const policy = getRadioInfiniteRefillPolicy(progressionStyle);

  // UPCOMING songs, excluding the currently playing song.
  if (
    originalQueue.length - index - 1 > policy.refillThreshold
  ) return 0;
  const { seed, generation: seedGeneration } =
    radioInfiniteSeedSession.getSnapshot();

  if (!seed) return 0;

  const queueRevision = getRadioQueueRevision();
  const seedIds = buildRadioInfiniteSeedIds(
    seed,
    originalQueue.map((track) => track.id),
  );
  const api = getApi();
  if (!api) throw new Error('Navidrome is unavailable.');

  const repeatGeneration = playbackSettingsStore.getState().repeatGeneration;

  const hasContextChanged = (): boolean =>
    playbackSettingsStore.getState().repeatGeneration !== repeatGeneration ||
    radioInfiniteSeedSession.getSnapshot().generation !== seedGeneration ||
    getRadioQueueRevision() !== queueRevision;

  const isContextCurrent = (): boolean => {
    const now = authStore.getState();

    return (
      canRefillRadioInfinite() &&
      !hasContextChanged() &&
      playbackSettingsStore.getState().repeatMode === 'radio' &&
      !offlineModeStore.getState().offlineMode &&
      playerStore.getState().queue === originalQueue &&
      now.username === auth.username &&
      now.password === auth.password &&
      now.serverUrl === auth.serverUrl &&
      now.legacyAuth === auth.legacyAuth &&
      now.isLoggedIn
    );
  };

  const refillId = `${Date.now()}-${++refillSequence}`;
  const log = (event: string, details: Record<string, unknown>): void => {
    logRadioInfinite(`REFILL ${event} ${JSON.stringify({ refillId, ...details })}`);
  };

  let phase = 'authentication';
  let outcome = 'failed';
  let appendedCount = 0;
  let escalationReason:
    | 'minimum-reached'
    | 'stages-exhausted'
    | 'recoverable-bridge-failure'
    | null = null;

  inFlight = true;
  try {
    log('started', {
      seed,
      seedGeneration,
      seedIds,
      queueRevision,
      queueLength: originalQueue.length,
      upcoming: originalQueue.length - index - 1,
      progressionStyle,
      target: policy.target,
      minimum: policy.minimum,
      requestSize: policy.requestSize,
      refillThreshold: policy.refillThreshold,
    });
    const salt = Array.from(await ExpoCrypto.getRandomBytesAsync(16))
      .map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const token = await ExpoCrypto.digestStringAsync(
      ExpoCrypto.CryptoDigestAlgorithm.MD5,
      auth.password + salt,
      { encoding: ExpoCrypto.CryptoEncoding.HEX },
    );

    const queueIds = originalQueue.map((track) => track.id);
    const usedSeedIds = new Set<string>();
    let eligible: Child[] = [];
    let replacement: RadioInfinitePrimaryReplacement | undefined;

    const assertCurrentContext = (): void => {
      if (!isContextCurrent()) {
        outcome = 'stale-context';
        throw new Error(
          'Playback queue or session changed; recommendations discarded.',
        );
      }
    };

    // Respect the user's latest duration preferences, including
    // changes made while a fallback request was in flight.
    const revalidateAccumulated = (): void => {
      const { radioMinDuration, radioMaxDuration } =
        playbackSettingsStore.getState();

      eligible = filterRadioInfiniteRecommendations(
        originalQueue,
        eligible,
        {
          minDuration: radioMinDuration,
          maxDuration: radioMaxDuration,
        },
        (candidate, reason) => {
          log('accumulated-candidate-rejected', {
            id: candidate.id,
            artist: candidate.artist,
            title: candidate.title,
            duration: candidate.duration,
            reason,
            minDuration: radioMinDuration,
            maxDuration: radioMaxDuration,
          });
        },
        policy.target,
      );
    };

    for (const stage of [1, 2, 3, 4] as const) {
      assertCurrentContext();
      revalidateAccumulated();

      if (eligible.length >= policy.minimum) break;

      let stageSeedIds: string[];

      if (stage === 1) {
        stageSeedIds = seedIds;
      } else if (stage === 2) {
        stageSeedIds = buildEarlierRadioInfiniteSeedIds(
          seed,
          queueIds,
        );
      } else {
        const previousPhase = phase;
        phase = 'random-seed-selection';

        const randomTracks = await getRandomSongs(
          RANDOM_SEED_POOL_SIZE,
        );

        assertCurrentContext();
        phase = previousPhase;
        revalidateAccumulated();

        if (!randomTracks?.length) {
          log('stage-skipped', {
            stage,
            reason: 'random-seeds-unavailable',
          });
          continue;
        }

        const primaryId = stage === 3
          ? seed.primarySeedId
          : queueIds[queueIds.length - 1];

        stageSeedIds = buildRandomRadioInfiniteSeedIds(
          primaryId,
          randomTracks.map((track) => track.id),
          [...usedSeedIds],
        );
      }

      if (!stageSeedIds.length) {
        log('stage-skipped', {
          stage,
          reason: 'no-distinct-seed-context',
        });
        continue;
      }

      stageSeedIds.forEach((id) => usedSeedIds.add(id));

      log('stage-started', {
        stage,
        seedIds: stageSeedIds,
        accumulatedCount: eligible.length,
        target: policy.target,
        minimum: policy.minimum,
        requestSize: policy.requestSize,
      });

      outcome = 'failed';

      let batch: Child[];

      try {
        batch = await processRadioInfiniteStage({
          username: auth.username,
          token,
          salt,
          seedIds: stageSeedIds,
          queue: [...originalQueue, ...eligible],
          maxAccepted: policy.target - eligible.length,
          requestSize: policy.requestSize,
          api,
          isContextCurrent,
          log: (event, details) => log(event, {
            stage,
            ...details,
          }),
          setPhase: (value) => { phase = value; },
          setOutcome: (value) => { outcome = value; },
        });
      } catch (error: unknown) {
        // Context invalidation always takes precedence over
        // recovering previously accepted recommendations.
        assertCurrentContext();

        if (!(error instanceof RecoverableRadioBridgeError)) {
          throw error;
        }

        revalidateAccumulated();

        if (!eligible.length) {
          throw error;
        }

        escalationReason = 'recoverable-bridge-failure';

        log('escalation-stopped', {
          stage,
          reason: 'recoverable-bridge-failure',
          accumulatedCount: eligible.length,
        });

        break;
      }

      assertCurrentContext();

      if (
        stage === 4 &&
        batch.length > 0 &&
        stageSeedIds[0] !== seed.primarySeedId
      ) {
        replacement = {
          primarySeedId: stageSeedIds[0],
          recommendationIds: batch.map((track) => track.id),
        };

        log('primary-replacement-proposed', {
          stage,
          previousPrimarySeedId: seed.primarySeedId,
          proposedPrimarySeedId: replacement.primarySeedId,
          recommendationIds: replacement.recommendationIds,
        });
      }

      eligible.push(...batch);
      revalidateAccumulated();

      log('stage-finished', {
        stage,
        acceptedCount: batch.length,
        accumulatedCount: eligible.length,
        minimumReached: eligible.length >= policy.minimum,
      });
    }

    assertCurrentContext();
    revalidateAccumulated();

    if (escalationReason === null) {
      escalationReason = eligible.length >= policy.minimum
        ? 'minimum-reached'
        : 'stages-exhausted';
    }

    if (!eligible.length) return 0;

    // Only forward Stage 4 provenance that survived final filtering.
    if (replacement) {
      const eligibleIds = new Set(eligible.map((track) => track.id));

      const recommendationIds = replacement.recommendationIds.filter(
        (id) => eligibleIds.has(id),
      );

      replacement = recommendationIds.length > 0
        ? { ...replacement, recommendationIds }
        : undefined;
    }

    phase = 'queue-append';
    const appended = await appendRadioInfiniteRecommendations(
      eligible,
      seedGeneration,
      isContextCurrent,
      refillId,
      ...(replacement ? [replacement] : []),
    );

    appendedCount = appended.length;
    outcome = appendedCount > 0 ? 'appended' : 'nothing-appended';
    return appendedCount;
  } finally {
    inFlight = false;
    log('finished', {
      outcome,
      phase,
      appendedCount,
      escalationReason,
    });
    // Reassess only when the request's context was superseded.
    if (hasContextChanged()) {
      requestRadioInfiniteRefill();
    }
  }
}

/** Best-effort trigger. Native playback must continue if recommendations fail. */
export function requestRadioInfiniteRefill(): void {
  if (playbackSettingsStore.getState().repeatMode !== 'radio') return;
  if (inFlight || !canRefillRadioInfinite()) return;
  if (offlineModeStore.getState().offlineMode) return;
  const state = playerStore.getState();
  const index = state.currentTrackIndex;
  if (index == null || index < 0 || index >= state.queue.length) return;
  const policy = getRadioInfiniteRefillPolicy(
    getRadioInfiniteProgressionStyle(),
  );
  if (state.queue.length - index - 1 > policy.refillThreshold) return;
  void refillRadioInfinite().catch((error: unknown) => {
    console.warn('[RadioInfinite] Refill failed:', error instanceof Error ? error.message : String(error));
  });
}
