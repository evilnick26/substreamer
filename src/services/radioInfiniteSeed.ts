import {
  DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  MAX_RADIO_INFINITE_SEED_LIFESPAN,
  sampleRadioInfiniteSeedLifespan,
  type RadioInfiniteSeedLifespanPolicy,
} from './radioInfiniteSeedLifespan';

export interface RadioInfiniteSeed {
  readonly primarySeedId: string;
  readonly remainingRefills: number;
}

/**
 * Issue #88: a provisional Stage 4 primary replacement.
 * Commit only if at least one of its recommendations is appended.
 */
export interface RadioInfinitePrimaryReplacement {
  readonly primarySeedId: string;
  readonly recommendationIds: readonly string[];
}

export function isValidRadioInfiniteSeed(
  value: unknown,
): value is RadioInfiniteSeed {
  if (typeof value !== 'object' || value === null) return false;

  const seed = value as Partial<RadioInfiniteSeed>;

  return (
    typeof seed.primarySeedId === 'string' &&
    seed.primarySeedId.trim().length > 0 &&
    typeof seed.remainingRefills === 'number' &&
    Number.isInteger(seed.remainingRefills) &&
    seed.remainingRefills >= 1 &&
    seed.remainingRefills <= MAX_RADIO_INFINITE_SEED_LIFESPAN
  );
}

export function createRadioInfiniteSeed(
  primarySeedId: string,
  lifespanPolicy: RadioInfiniteSeedLifespanPolicy =
    DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
): RadioInfiniteSeed {
  if (!primarySeedId.trim()) {
    throw new Error('Radio Infinite requires a primary seed ID.');
  }

  return {
    primarySeedId,
    remainingRefills: sampleRadioInfiniteSeedLifespan(
      lifespanPolicy,
    ),
  };
}

export function buildRadioInfiniteSeedIds(
  seed: RadioInfiniteSeed,
  queueIds: readonly string[],
): string[] {
  return [...new Set([seed.primarySeedId, ...queueIds.slice(-2)])];
}

/**
 * Issue #88: use the two queue positions preceding the normal
 * tail seeds. Return no seeds if this provides no new context.
 */
export function buildEarlierRadioInfiniteSeedIds(
  seed: RadioInfiniteSeed,
  queueIds: readonly string[],
): string[] {
  const standardIds = new Set(
    buildRadioInfiniteSeedIds(seed, queueIds),
  );

  const earlierIds = [...new Set(queueIds.slice(-4, -2))]
    .filter((id) => id.trim().length > 0 && !standardIds.has(id));

  if (!earlierIds.length) return [];

  return [seed.primarySeedId, ...earlierIds];
}

/**
 * Issue #88: select up to two distinct random library seeds.
 * The caller supplies previously used IDs to avoid repeated context.
 */
export function buildRandomRadioInfiniteSeedIds(
  primarySeedId: string,
  randomIds: readonly string[],
  excludedIds: readonly string[] = [],
): string[] {
  if (!primarySeedId.trim()) return [];

  const excluded = new Set([primarySeedId, ...excludedIds]);

  const selected = [...new Set(randomIds)]
    .filter((id) => id.trim().length > 0 && !excluded.has(id))
    .slice(0, 2);

  if (!selected.length) return [];

  return [primarySeedId, ...selected];
}

export function advanceRadioInfiniteSeed(
  seed: RadioInfiniteSeed,
  appendedIds: readonly string[],
  replacement?: RadioInfinitePrimaryReplacement,
  lifespanPolicy: RadioInfiniteSeedLifespanPolicy =
    DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
): RadioInfiniteSeed {
  if (appendedIds.length === 0) return seed;

  if (
    replacement &&
    replacement.primarySeedId.trim().length > 0 &&
    replacement.primarySeedId !== seed.primarySeedId &&
    replacement.recommendationIds.some(
      (id) => appendedIds.includes(id),
    )
  ) {
    return createRadioInfiniteSeed(replacement.primarySeedId, lifespanPolicy);
  }

  if (seed.remainingRefills === 1) {
    return createRadioInfiniteSeed(appendedIds[0], lifespanPolicy);
  }

  return {
    ...seed,
    remainingRefills: seed.remainingRefills - 1,
  };
}

export class RadioInfiniteSeedSession {
  private seed: RadioInfiniteSeed | null = null;
  private generation = 0;

  getSnapshot(): {
    seed: RadioInfiniteSeed | null;
    generation: number;
  } {
    return {
      seed: this.seed,
      generation: this.generation,
    };
  }

  reset(
    primarySeedId: string,
    lifespanPolicy: RadioInfiniteSeedLifespanPolicy =
      DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  ): void {
    this.seed = createRadioInfiniteSeed(primarySeedId, lifespanPolicy);
    this.generation += 1;
  }

  invalidate(): void {
    this.generation += 1;
  }

  clear(): void {
    this.seed = null;
    this.invalidate();
  }

  restore(value: unknown): boolean {
    if (!isValidRadioInfiniteSeed(value)) {
      this.clear();
      return false;
    }

    this.seed = {
      primarySeedId: value.primarySeedId,
      remainingRefills: value.remainingRefills,
    };
    this.generation += 1;
    return true;
  }

  completeRefill(
    generation: number,
    appendedIds: readonly string[],
    replacement?: RadioInfinitePrimaryReplacement,
    lifespanPolicy: RadioInfiniteSeedLifespanPolicy =
      DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  ): boolean {
    if (
      generation !== this.generation ||
      this.seed === null ||
      appendedIds.length === 0
    ) {
      return false;
    }

    this.seed = advanceRadioInfiniteSeed(
      this.seed,
      appendedIds,
      replacement,
      lifespanPolicy,
    );
    return true;
  }
}

export const radioInfiniteSeedSession = new RadioInfiniteSeedSession();
