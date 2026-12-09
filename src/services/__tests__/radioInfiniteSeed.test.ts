import {
  advanceRadioInfiniteSeed,
  buildRadioInfiniteSeedIds,
  buildEarlierRadioInfiniteSeedIds,
  buildRandomRadioInfiniteSeedIds,
  createRadioInfiniteSeed,
  isValidRadioInfiniteSeed,
  RadioInfiniteSeedSession,
} from '../radioInfiniteSeed';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Radio Infinite seed lifecycle', () => {
  it.each([
    [0, 3],
    [0.32, 3],
    [0.34, 4],
    [0.65, 4],
    [0.67, 5],
    [0.999999, 5],
  ])('maps random value %s to lifespan %s', (random, lifespan) => {
    jest.spyOn(Math, 'random').mockReturnValue(random);

    expect(createRadioInfiniteSeed('primary')).toEqual({
      primarySeedId: 'primary',
      remainingRefills: lifespan,
    });
  });

  it('rejects an empty primary ID', () => {
    expect(() => createRadioInfiniteSeed('')).toThrow();
    expect(() => createRadioInfiniteSeed(' ')).toThrow();
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'accepts a persisted remaining lifespan of %s',
    (remainingRefills) => {
      expect(
        isValidRadioInfiniteSeed({
          primarySeedId: 'primary',
          remainingRefills,
        }),
      ).toBe(true);
    },
  );

  it.each([
    null,
    undefined,
    'primary',
    {},
    { primarySeedId: '', remainingRefills: 3 },
    { primarySeedId: ' ', remainingRefills: 3 },
    { primarySeedId: 123, remainingRefills: 3 },
    { primarySeedId: 'primary' },
    { primarySeedId: 'primary', remainingRefills: '3' },
    { primarySeedId: 'primary', remainingRefills: 0 },
    { primarySeedId: 'primary', remainingRefills: -1 },
    { primarySeedId: 'primary', remainingRefills: 11 },
    { primarySeedId: 'primary', remainingRefills: 2.5 },
    { primarySeedId: 'primary', remainingRefills: NaN },
    { primarySeedId: 'primary', remainingRefills: Infinity },
  ])('rejects invalid persisted state %#', (value) => {
    expect(isValidRadioInfiniteSeed(value)).toBe(false);
  });

  it('uses the primary followed by the last two queue IDs', () => {
    const seed = createRadioInfiniteSeed('primary');

    expect(
      buildRadioInfiniteSeedIds(seed, ['a', 'b', 'c', 'd']),
    ).toEqual(['primary', 'c', 'd']);
  });

  it('deduplicates IDs while retaining primary precedence', () => {
    const seed = createRadioInfiniteSeed('primary');

    expect(
      buildRadioInfiniteSeedIds(seed, ['a', 'b', 'primary']),
    ).toEqual(['primary', 'b']);

    expect(
      buildRadioInfiniteSeedIds(seed, ['a', 'a']),
    ).toEqual(['primary', 'a']);
  });

  it('handles short and empty queues', () => {
    const seed = createRadioInfiniteSeed('primary');

    expect(buildRadioInfiniteSeedIds(seed, [])).toEqual(['primary']);
    expect(buildRadioInfiniteSeedIds(seed, ['a'])).toEqual([
      'primary',
      'a',
    ]);
    expect(buildRadioInfiniteSeedIds(seed, ['primary'])).toEqual([
      'primary',
    ]);
  });

  it('does not consume lifespan for an empty append', () => {
    const seed = createRadioInfiniteSeed('primary');

    expect(advanceRadioInfiniteSeed(seed, [])).toBe(seed);
  });

  it.each([3, 4, 5])(
    'rotates after exactly %s successful refills',
    (lifespan) => {
      jest.spyOn(Math, 'random').mockReturnValue(0.5);

      let seed = {
        primarySeedId: 'original',
        remainingRefills: lifespan,
      };

      for (let i = 1; i < lifespan; i += 1) {
        seed = advanceRadioInfiniteSeed(seed, [`refill-${i}`]);

        expect(seed.primarySeedId).toBe('original');
        expect(seed.remainingRefills).toBe(lifespan - i);

        expect(advanceRadioInfiniteSeed(seed, [])).toBe(seed);
      }

      seed = advanceRadioInfiniteSeed(seed, ['first', 'second']);

      expect(seed).toEqual({
        primarySeedId: 'first',
        remainingRefills: 4,
      });
    },
  );

  it('counts a multi-track append as one successful refill', () => {
    const seed = {
      primarySeedId: 'primary',
      remainingRefills: 5,
    };

    expect(
      advanceRadioInfiniteSeed(seed, ['a', 'b', 'c']),
    ).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 4,
    });

    expect(seed.remainingRefills).toBe(5);
  });
});

describe('Radio Infinite seed session', () => {
  it('starts without a primary', () => {
    const session = new RadioInfiniteSeedSession();

    expect(session.getSnapshot()).toEqual({
      seed: null,
      generation: 0,
    });

    expect(session.completeRefill(0, ['a'])).toBe(false);
  });

  it('invalidates old requests when a new primary is selected', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('old');
    const previous = session.getSnapshot();

    session.reset('new');
    const current = session.getSnapshot();

    expect(current.generation).toBe(previous.generation + 1);
    expect(current.seed?.primarySeedId).toBe('new');
    expect(session.completeRefill(previous.generation, ['a'])).toBe(false);
    expect(session.getSnapshot()).toEqual(current);
  });

  it('invalidates requests even when the same primary is reselected', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('primary');
    const previous = session.getSnapshot();

    session.reset('primary');

    expect(session.completeRefill(previous.generation, ['a'])).toBe(false);
  });

  it('invalidates outstanding requests when cleared', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('primary');
    const previous = session.getSnapshot();

    session.clear();

    expect(session.getSnapshot().seed).toBeNull();
    expect(session.completeRefill(previous.generation, ['a'])).toBe(false);
  });

  it('restores the exact remaining lifespan without rerandomising', () => {
    const random = jest.spyOn(Math, 'random');
    const session = new RadioInfiniteSeedSession();

    const persisted = {
      primarySeedId: 'restored',
      remainingRefills: 2,
    };

    expect(session.restore(persisted)).toBe(true);
    expect(session.getSnapshot().seed).toEqual(persisted);
    expect(session.getSnapshot().seed).not.toBe(persisted);
    expect(random).not.toHaveBeenCalled();
  });

  it('invalidates old requests when restoring a valid seed', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('old');
    const previous = session.getSnapshot();

    session.restore({
      primarySeedId: 'restored',
      remainingRefills: 2,
    });

    expect(session.completeRefill(previous.generation, ['a'])).toBe(false);
    expect(session.getSnapshot().seed?.primarySeedId).toBe('restored');
  });

  it('clears context when persisted state is invalid', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('primary');
    const previous = session.getSnapshot();

    expect(session.restore({ remainingRefills: 9 })).toBe(false);
    expect(session.getSnapshot().seed).toBeNull();
    expect(session.getSnapshot().generation).toBe(previous.generation + 1);
  });

  it('does not change state for an empty refill', () => {
    const session = new RadioInfiniteSeedSession();

    session.reset('primary');
    const previous = session.getSnapshot();

    expect(session.completeRefill(previous.generation, [])).toBe(false);
    expect(session.getSnapshot()).toEqual(previous);
  });

  it('decrements and rotates without changing session generation', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);

    const session = new RadioInfiniteSeedSession();

    session.restore({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });

    const { generation } = session.getSnapshot();

    expect(session.completeRefill(generation, ['a'])).toBe(true);
    expect(session.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'primary',
        remainingRefills: 1,
      },
      generation,
    });

    expect(session.completeRefill(generation, ['b', 'c'])).toBe(true);
    expect(session.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'b',
        remainingRefills: 3,
      },
      generation,
    });
  });
});

describe('Radio Infinite generation invalidation', () => {
  it('invalidates outstanding requests without discarding musical context', () => {
    const { RadioInfiniteSeedSession } = require('../radioInfiniteSeed');
    const session = new RadioInfiniteSeedSession();

    session.restore({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });

    const previous = session.getSnapshot();

    session.invalidate();

    const current = session.getSnapshot();

    expect(current.seed).toEqual(previous.seed);
    expect(current.generation).toBe(previous.generation + 1);

    expect(
      session.completeRefill(previous.generation, ['stale']),
    ).toBe(false);

    expect(session.getSnapshot()).toEqual(current);
  });
});


describe('Radio Infinite fallback seed selection (#088)', () => {
  const seed = {
    primarySeedId: 'primary',
    remainingRefills: 3,
  };

  describe('earlier queue context', () => {
    it('uses the two positions preceding the standard tail seeds', () => {
      expect(buildEarlierRadioInfiniteSeedIds(
        seed,
        ['old', 'a', 'b', 'c', 'd'],
      )).toEqual(['primary', 'a', 'b']);
    });

    it.each([
      [],
      ['primary'],
      ['a'],
      ['a', 'b'],
    ])('skips earlier context for short queue %#', (...queueIds) => {
      expect(buildEarlierRadioInfiniteSeedIds(
        seed,
        queueIds,
      )).toEqual([]);
    });

    it('uses one earlier track when only one is available', () => {
      expect(buildEarlierRadioInfiniteSeedIds(
        seed,
        ['a', 'b', 'c'],
      )).toEqual(['primary', 'a']);
    });

    it('skips earlier context when it repeats standard seeds', () => {
      expect(buildEarlierRadioInfiniteSeedIds(
        seed,
        ['primary', 'a', 'a', 'b'],
      )).toEqual([]);
    });

    it('deduplicates earlier tracks', () => {
      expect(buildEarlierRadioInfiniteSeedIds(
        seed,
        ['a', 'a', 'b', 'c'],
      )).toEqual(['primary', 'a']);
    });

    it('does not modify the original queue or seed', () => {
      const queueIds = ['a', 'b', 'c', 'd'];

      buildEarlierRadioInfiniteSeedIds(seed, queueIds);

      expect(queueIds).toEqual(['a', 'b', 'c', 'd']);
      expect(seed).toEqual({
        primarySeedId: 'primary',
        remainingRefills: 3,
      });
    });
  });

  describe('random library context', () => {
    it('selects the first two suitable random IDs', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        ['a', 'b', 'c', 'd'],
      )).toEqual(['primary', 'a', 'b']);
    });

    it('excludes the primary, duplicates and previously used seeds', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        ['primary', 'old', 'a', 'a', 'b', 'c'],
        ['old'],
      )).toEqual(['primary', 'a', 'b']);
    });

    it('ignores empty and whitespace-only IDs', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        ['', ' ', 'a', 'b'],
      )).toEqual(['primary', 'a', 'b']);
    });

    it('allows one random seed when only one is suitable', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        ['primary', 'a', 'a'],
      )).toEqual(['primary', 'a']);
    });

    it('returns no seeds when no new context is available', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        ['primary', 'old'],
        ['old'],
      )).toEqual([]);

      expect(buildRandomRadioInfiniteSeedIds(
        'primary',
        [],
      )).toEqual([]);
    });

    it('supports a replacement primary without changing active seed state', () => {
      expect(buildRandomRadioInfiniteSeedIds(
        'queue-tail',
        ['old-random-a', 'old-random-b', 'new-a', 'new-b'],
        ['primary', 'old-random-a', 'old-random-b'],
      )).toEqual(['queue-tail', 'new-a', 'new-b']);

      expect(seed.primarySeedId).toBe('primary');
      expect(seed.remainingRefills).toBe(3);
    });

    it('does not modify the supplied random or excluded IDs', () => {
      const randomIds = ['old', 'a', 'b', 'c'];
      const excludedIds = ['old'];

      buildRandomRadioInfiniteSeedIds(
        'primary',
        randomIds,
        excludedIds,
      );

      expect(randomIds).toEqual(['old', 'a', 'b', 'c']);
      expect(excludedIds).toEqual(['old']);
    });
  });
});


describe('Radio Infinite Stage 4 primary replacement (#088)', () => {
  const original = {
    primarySeedId: 'primary',
    remainingRefills: 3,
  };

  const replacement = {
    primarySeedId: 'queue-tail',
    recommendationIds: ['stage4-a', 'stage4-b'],
  };

  it.each([
    [0, 3],
    [0.5, 4],
    [0.99, 5],
  ])('establishes a replacement with fresh lifespan %s -> %s',
    (random, lifespan) => {
      jest.spyOn(Math, 'random').mockReturnValue(random);

      expect(advanceRadioInfiniteSeed(
        original,
        ['stage1-a', 'stage4-b'],
        replacement,
      )).toEqual({
        primarySeedId: 'queue-tail',
        remainingRefills: lifespan,
      });
    },
  );

  it('does not consume the new primary lifespan immediately', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);

    const next = advanceRadioInfiniteSeed(
      original,
      ['stage4-a', 'stage4-b'],
      replacement,
    );

    expect(next.remainingRefills).toBe(4);

    expect(advanceRadioInfiniteSeed(next, ['next-refill']))
      .toEqual({
        primarySeedId: 'queue-tail',
        remainingRefills: 3,
      });
  });

  it('retains ordinary accounting if no Stage 4 tracks were appended', () => {
    const random = jest.spyOn(Math, 'random');

    expect(advanceRadioInfiniteSeed(
      original,
      ['stage1-a', 'stage2-a'],
      replacement,
    )).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });

    expect(random).not.toHaveBeenCalled();
  });

  it('does not replace the primary for an empty append', () => {
    expect(advanceRadioInfiniteSeed(
      original,
      [],
      replacement,
    )).toBe(original);
  });

  it('does not replace the primary for an empty Stage 4 contribution', () => {
    expect(advanceRadioInfiniteSeed(
      original,
      ['stage1-a'],
      {
        ...replacement,
        recommendationIds: [],
      },
    )).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });
  });

  it('gives successful Stage 4 replacement precedence over ordinary rotation', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);

    expect(advanceRadioInfiniteSeed(
      { ...original, remainingRefills: 1 },
      ['stage1-a', 'stage4-a'],
      replacement,
    )).toEqual({
      primarySeedId: 'queue-tail',
      remainingRefills: 4,
    });
  });

  it('preserves ordinary rotation if Stage 4 contributes nothing', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);

    expect(advanceRadioInfiniteSeed(
      { ...original, remainingRefills: 1 },
      ['stage1-a', 'stage2-a'],
      replacement,
    )).toEqual({
      primarySeedId: 'stage1-a',
      remainingRefills: 4,
    });
  });

  it('does not reset lifespan when Stage 4 reuses the existing primary', () => {
    const random = jest.spyOn(Math, 'random');

    expect(advanceRadioInfiniteSeed(
      original,
      ['stage4-a'],
      {
        ...replacement,
        primarySeedId: 'primary',
      },
    )).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });

    expect(random).not.toHaveBeenCalled();
  });

  it('ignores an invalid replacement primary ID', () => {
    expect(advanceRadioInfiniteSeed(
      original,
      ['stage4-a'],
      {
        ...replacement,
        primarySeedId: ' ',
      },
    )).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });
  });

  it('does not mutate the original seed or replacement proposal', () => {
    const before = { ...original };
    const proposal = {
      ...replacement,
      recommendationIds: [...replacement.recommendationIds],
    };

    advanceRadioInfiniteSeed(
      original,
      ['stage4-a'],
      proposal,
    );

    expect(original).toEqual(before);
    expect(proposal).toEqual(replacement);
  });

  it('commits a successful replacement without changing generation', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);

    const session = new RadioInfiniteSeedSession();
    session.restore(original);

    const { generation } = session.getSnapshot();

    expect(session.completeRefill(
      generation,
      ['stage1-a', 'stage4-a'],
      replacement,
    )).toBe(true);

    expect(session.getSnapshot()).toEqual({
      seed: {
        primarySeedId: 'queue-tail',
        remainingRefills: 4,
      },
      generation,
    });
  });

  it('rejects a replacement proposed by a superseded session', () => {
    const session = new RadioInfiniteSeedSession();
    session.restore(original);

    const { generation } = session.getSnapshot();

    session.reset('new-session');
    const current = session.getSnapshot();

    expect(session.completeRefill(
      generation,
      ['stage4-a'],
      replacement,
    )).toBe(false);

    expect(session.getSnapshot()).toEqual(current);
  });

  it('rejects replacement when no tracks were appended', () => {
    const session = new RadioInfiniteSeedSession();
    session.restore(original);

    const previous = session.getSnapshot();

    expect(session.completeRefill(
      previous.generation,
      [],
      replacement,
    )).toBe(false);

    expect(session.getSnapshot()).toEqual(previous);
  });

  it('cannot establish a replacement after the session is cleared', () => {
    const session = new RadioInfiniteSeedSession();
    session.restore(original);
    session.clear();

    const previous = session.getSnapshot();

    expect(session.completeRefill(
      previous.generation,
      ['stage4-a'],
      replacement,
    )).toBe(false);

    expect(session.getSnapshot()).toEqual(previous);
  });
});

describe('Issue #101 configurable seed lifecycle', () => {
  const fixed = {
    primarySeedBase: 2,
    primarySeedVarianceEnabled: false,
    primarySeedVarianceAmount: 1,
    primarySeedVarianceType: 'BOTH' as const,
  };

  const extended = {
    primarySeedBase: 5,
    primarySeedVarianceEnabled: true,
    primarySeedVarianceAmount: 5,
    primarySeedVarianceType: 'HIGHER' as const,
  };

  it('assigns a fixed non-default initial lifespan without randomness', () => {
    const random = jest.spyOn(Math, 'random');
    const session = new RadioInfiniteSeedSession();

    session.reset('primary', fixed);

    expect(session.getSnapshot().seed).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 2,
    });
    expect(random).not.toHaveBeenCalled();
  });

  it('supports an initial lifespan of ten', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999999);

    expect(createRadioInfiniteSeed('primary', extended)).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 10,
    });
  });

  it('uses the supplied policy for natural rotation', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999999);
    const session = new RadioInfiniteSeedSession();
    session.reset('primary', fixed);

    const { generation } = session.getSnapshot();

    expect(session.completeRefill(
      generation, ['a', 'b'], undefined, extended,
    )).toBe(true);

    expect(session.getSnapshot().seed).toEqual({
      primarySeedId: 'primary',
      remainingRefills: 1,
    });

    expect(session.completeRefill(
      generation, ['c', 'd'], undefined, extended,
    )).toBe(true);

    expect(session.getSnapshot().seed).toEqual({
      primarySeedId: 'c',
      remainingRefills: 10,
    });
  });

  it('uses the supplied policy for emergency replacement', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999999);
    const session = new RadioInfiniteSeedSession();
    session.reset('primary', fixed);

    const { generation } = session.getSnapshot();

    expect(session.completeRefill(
      generation,
      ['ordinary', 'replacement-track'],
      {
        primarySeedId: 'replacement',
        recommendationIds: ['replacement-track'],
      },
      extended,
    )).toBe(true);

    expect(session.getSnapshot()).toEqual({
      generation,
      seed: {
        primarySeedId: 'replacement',
        remainingRefills: 10,
      },
    });
  });

  it('does not resample an existing seed on policy change', () => {
    const session = new RadioInfiniteSeedSession();
    session.restore({
      primarySeedId: 'primary',
      remainingRefills: 10,
    });

    const random = jest.spyOn(Math, 'random');
    const { generation } = session.getSnapshot();

    expect(session.completeRefill(
      generation, ['a'], undefined, fixed,
    )).toBe(true);

    expect(session.getSnapshot().seed?.remainingRefills).toBe(9);
    expect(random).not.toHaveBeenCalled();
  });

  it('does not sample or consume lifespan for empty or stale refills', () => {
    const session = new RadioInfiniteSeedSession();
    session.reset('primary', fixed);

    const before = session.getSnapshot();
    const random = jest.spyOn(Math, 'random');

    expect(session.completeRefill(
      before.generation, [], undefined, extended,
    )).toBe(false);

    expect(session.completeRefill(
      before.generation - 1, ['stale'], undefined, extended,
    )).toBe(false);

    expect(session.getSnapshot()).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });

  it.each([6, 7, 8, 9, 10])(
    'restores lifespan %s without sampling',
    (remainingRefills) => {
      const random = jest.spyOn(Math, 'random');
      const session = new RadioInfiniteSeedSession();

      const seed = {
        primarySeedId: 'primary',
        remainingRefills,
      };

      expect(session.restore(seed)).toBe(true);
      expect(session.getSnapshot().seed).toEqual(seed);
      expect(random).not.toHaveBeenCalled();
    },
  );
});
