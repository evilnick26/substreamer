import {
  assertValidRadioInfiniteSeedLifespanPolicy,
  DEFAULT_RADIO_INFINITE_SEED_LIFESPAN,
  getRadioInfiniteSeedLifespanRange,
  MAX_RADIO_INFINITE_SEED_LIFESPAN,
  sampleRadioInfiniteSeedLifespan,
  type RadioInfiniteSeedLifespanPolicy,
} from '../radioInfiniteSeedLifespan';

const defaults = DEFAULT_RADIO_INFINITE_SEED_LIFESPAN;

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Radio Infinite Primary Seed lifespan', () => {
  it('preserves the factory range and immutable defaults', () => {
    expect(Object.isFrozen(defaults)).toBe(true);
    expect(getRadioInfiniteSeedLifespanRange(defaults)).toEqual({
      minimum: 3,
      maximum: 5,
    });
    expect(MAX_RADIO_INFINITE_SEED_LIFESPAN).toBe(10);
  });

  const configurations = [1, 2, 3, 4, 5].flatMap((base) =>
    [1, 2, 3, 4, 5].flatMap((amount) =>
      [false, true].flatMap((enabled) =>
        (['LOWER', 'HIGHER', 'BOTH'] as const).map((type) => ({
          primarySeedBase: base,
          primarySeedVarianceEnabled: enabled,
          primarySeedVarianceAmount: amount,
          primarySeedVarianceType: type,
        })),
      ),
    ),
  );

  it.each(configurations)(
    'samples every valid outcome for configuration %#',
    (policy) => {
      const {
        primarySeedBase: base,
        primarySeedVarianceAmount: amount,
        primarySeedVarianceEnabled: enabled,
        primarySeedVarianceType: type,
      } = policy;

      const permitted = Array.from(
        { length: MAX_RADIO_INFINITE_SEED_LIFESPAN },
        (_, index) => index + 1,
      ).filter((value) => {
        if (!enabled) return value === base;
        if (Math.abs(value - base) > amount) return false;
        if (type === 'LOWER') return value <= base;
        if (type === 'HIGHER') return value >= base;
        return true;
      });

      expect(getRadioInfiniteSeedLifespanRange(policy)).toEqual({
        minimum: permitted[0],
        maximum: permitted[permitted.length - 1],
      });

      const random = jest.spyOn(Math, 'random');

      permitted.forEach((expected, index) => {
        random.mockReturnValue((index + 0.5) / permitted.length);
        expect(sampleRadioInfiniteSeedLifespan(policy)).toBe(expected);
      });

      random.mockReturnValue(0);
      expect(sampleRadioInfiniteSeedLifespan(policy)).toBe(permitted[0]);

      random.mockReturnValue(0.999999);
      expect(sampleRadioInfiniteSeedLifespan(policy)).toBe(
        permitted[permitted.length - 1],
      );
    },
  );

  it('does not consume randomness or mutate hidden settings when disabled', () => {
    const policy = Object.freeze({
      ...defaults,
      primarySeedVarianceEnabled: false,
      primarySeedVarianceAmount: 5,
      primarySeedVarianceType: 'HIGHER' as const,
    });

    const random = jest.spyOn(Math, 'random');

    expect(sampleRadioInfiniteSeedLifespan(policy)).toBe(4);
    expect(random).not.toHaveBeenCalled();
    expect(policy.primarySeedVarianceAmount).toBe(5);
    expect(policy.primarySeedVarianceType).toBe('HIGHER');
  });

  it.each([
    { primarySeedBase: 0 },
    { primarySeedBase: 6 },
    { primarySeedBase: 1.5 },
    { primarySeedBase: NaN },
    { primarySeedBase: Infinity },
    { primarySeedBase: '4' },
    { primarySeedVarianceEnabled: 1 },
    { primarySeedVarianceEnabled: 'true' },
    { primarySeedVarianceEnabled: null },
    { primarySeedVarianceAmount: 0 },
    { primarySeedVarianceAmount: 6 },
    { primarySeedVarianceAmount: 2.5 },
    { primarySeedVarianceAmount: NaN },
    { primarySeedVarianceAmount: Infinity },
    { primarySeedVarianceAmount: '1' },
    { primarySeedVarianceType: 'UNKNOWN' },
    { primarySeedVarianceType: null },
    { primarySeedVarianceType: undefined },
  ])('rejects invalid configuration %#', (override) => {
    const policy = {
      ...defaults,
      ...override,
    } as RadioInfiniteSeedLifespanPolicy;

    expect(() =>
      assertValidRadioInfiniteSeedLifespanPolicy(policy),
    ).toThrow();

    expect(() =>
      getRadioInfiniteSeedLifespanRange(policy),
    ).toThrow();

    expect(() =>
      sampleRadioInfiniteSeedLifespan(policy),
    ).toThrow();
  });
});
