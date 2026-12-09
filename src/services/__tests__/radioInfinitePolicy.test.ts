import {
  DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE,
  DEFAULT_RADIO_INFINITE_REFILL_POLICY,
  RADIO_INFINITE_REFILL_POLICIES,
  getRadioInfiniteProgressionStyle,
  setRadioInfiniteProgressionStyle,
  getRadioInfiniteRefillPolicy,
  setRadioInfiniteRefillPolicy,
  resetRadioInfiniteRefillPolicy,
  resetAllRadioInfiniteRefillPolicies,
} from '../radioInfinitePolicy';

import type {
  RadioInfiniteProgressionStyle,
  RadioInfiniteRefillPolicy,
} from '../radioInfinitePolicy';

const styles: RadioInfiniteProgressionStyle[] = [
  'spontaneous',
  'adventurous',
  'balanced',
  'considered',
  'user-defined',
];

const customPolicy: RadioInfiniteRefillPolicy = {
  target: 12,
  minimum: 6,
  requestSize: 24,
  refillThreshold: 5,
  primarySeedBase: 4,
  primarySeedVarianceEnabled: true,
  primarySeedVarianceAmount: 1,
  primarySeedVarianceType: 'BOTH' as const,
};

beforeEach(() => {
  resetAllRadioInfiniteRefillPolicies();
  setRadioInfiniteProgressionStyle('balanced');
});

afterEach(() => {
  resetAllRadioInfiniteRefillPolicies();
  setRadioInfiniteProgressionStyle('balanced');
});

describe('Radio Infinite factory defaults (#088)', () => {
  test('defines exactly five progression styles', () => {
    expect(Object.keys(RADIO_INFINITE_REFILL_POLICIES)).toEqual(
      styles,
    );
  });

  test('defaults to Balanced', () => {
    expect(DEFAULT_RADIO_INFINITE_PROGRESSION_STYLE).toBe(
      'balanced',
    );
    expect(getRadioInfiniteProgressionStyle()).toBe('balanced');
    expect(DEFAULT_RADIO_INFINITE_REFILL_POLICY).toBe(
      RADIO_INFINITE_REFILL_POLICIES.balanced,
    );
  });

  test.each([
    ['spontaneous', 3, 3, 8, 1],
    ['adventurous', 5, 3, 10, 2],
    ['balanced', 10, 5, 20, 3],
    ['considered', 15, 10, 30, 4],
    ['user-defined', 10, 5, 20, 3],
  ] as Array<
    [RadioInfiniteProgressionStyle, number, number, number, number]
  >)(
    '%s has the agreed factory values',
    (style, target, minimum, requestSize, refillThreshold) => {
      expect(getRadioInfiniteRefillPolicy(style)).toEqual({
        target,
        minimum,
        requestSize,
        refillThreshold,
        primarySeedBase: 4,
        primarySeedVarianceEnabled: true,
        primarySeedVarianceAmount: 1,
        primarySeedVarianceType: 'BOTH' as const,
      });
    },
  );

  test('freezes the factory policy collection', () => {
    expect(Object.isFrozen(RADIO_INFINITE_REFILL_POLICIES)).toBe(
      true,
    );
  });

  test.each(styles)('freezes the %s factory policy', (style) => {
    expect(Object.isFrozen(getRadioInfiniteRefillPolicy(style)))
      .toBe(true);
  });

  test('User-defined has independent factory values', () => {
    expect(getRadioInfiniteRefillPolicy('user-defined')).toEqual(
      getRadioInfiniteRefillPolicy('balanced'),
    );
    expect(getRadioInfiniteRefillPolicy('user-defined')).not.toBe(
      getRadioInfiniteRefillPolicy('balanced'),
    );
  });
});

describe('Radio Infinite policy overrides (#088)', () => {
  test.each(styles)('supports selecting %s', (style) => {
    setRadioInfiniteProgressionStyle(style);
    expect(getRadioInfiniteProgressionStyle()).toBe(style);
  });

  test.each(styles)(
    'supports independently configuring %s',
    (style) => {
      setRadioInfiniteRefillPolicy(style, customPolicy);

      expect(getRadioInfiniteRefillPolicy(style)).toEqual(
        customPolicy,
      );

      for (const other of styles) {
        if (other !== style) {
          expect(getRadioInfiniteRefillPolicy(other)).toBe(
            RADIO_INFINITE_REFILL_POLICIES[other],
          );
        }
      }
    },
  );

  test('copies and freezes an override', () => {
    const input = { ...customPolicy };

    setRadioInfiniteRefillPolicy('balanced', input);

    const effective = getRadioInfiniteRefillPolicy('balanced');

    expect(effective).not.toBe(input);
    expect(Object.isFrozen(effective)).toBe(true);

    input.target = 20;

    expect(effective.target).toBe(12);
  });

  test('preserves captured snapshots when an override changes', () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);

    const snapshot = getRadioInfiniteRefillPolicy('balanced');

    setRadioInfiniteRefillPolicy('balanced', {
      ...customPolicy,
      target: 20,
    });

    expect(snapshot).toEqual(customPolicy);
    expect(getRadioInfiniteRefillPolicy('balanced').target).toBe(
      20,
    );
  });

  test('preserves captured snapshots when a policy is reset', () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);

    const snapshot = getRadioInfiniteRefillPolicy('balanced');

    resetRadioInfiniteRefillPolicy('balanced');

    expect(snapshot).toEqual(customPolicy);
    expect(getRadioInfiniteRefillPolicy('balanced')).toBe(
      RADIO_INFINITE_REFILL_POLICIES.balanced,
    );
  });

  test('resets one policy without affecting another', () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);
    setRadioInfiniteRefillPolicy('user-defined', customPolicy);

    resetRadioInfiniteRefillPolicy('balanced');

    expect(getRadioInfiniteRefillPolicy('balanced')).toBe(
      RADIO_INFINITE_REFILL_POLICIES.balanced,
    );
    expect(getRadioInfiniteRefillPolicy('user-defined')).toEqual(
      customPolicy,
    );
  });

  test('resets all policies without changing the selected style', () => {
    for (const style of styles) {
      setRadioInfiniteRefillPolicy(style, customPolicy);
    }

    setRadioInfiniteProgressionStyle('user-defined');
    resetAllRadioInfiniteRefillPolicies();

    for (const style of styles) {
      expect(getRadioInfiniteRefillPolicy(style)).toBe(
        RADIO_INFINITE_REFILL_POLICIES[style],
      );
    }

    expect(getRadioInfiniteProgressionStyle()).toBe('user-defined');
  });

  test('retains overrides when switching progression styles', () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);

    setRadioInfiniteProgressionStyle('spontaneous');
    setRadioInfiniteProgressionStyle('balanced');

    expect(getRadioInfiniteRefillPolicy('balanced')).toEqual(
      customPolicy,
    );
  });

  test('never modifies factory defaults', () => {
    setRadioInfiniteRefillPolicy('balanced', customPolicy);

    expect(DEFAULT_RADIO_INFINITE_REFILL_POLICY).toEqual({
      target: 10,
      minimum: 5,
      requestSize: 20,
      refillThreshold: 3,
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    });
  });
});

describe('Radio Infinite policy validation (#088)', () => {
  test.each([
    {
      target: 1,
      minimum: 1,
      requestSize: 1,
      refillThreshold: 0,
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    },
    {
      target: 30,
      minimum: 30,
      requestSize: 30,
      refillThreshold: 15,
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    },
    {
      target: 30,
      minimum: 20,
      requestSize: 1,
      refillThreshold: 15,
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH' as const,
    },
  ])('accepts valid boundary configuration %j', (policy) => {
    setRadioInfiniteRefillPolicy('balanced', policy);

    expect(getRadioInfiniteRefillPolicy('balanced')).toEqual(
      policy,
    );
  });

  const invalidValues: Array<
    [keyof RadioInfiniteRefillPolicy, number]
  > = [
    ['target', 0],
    ['target', -1],
    ['target', 31],
    ['target', 12.5],
    ['minimum', 0],
    ['minimum', -1],
    ['minimum', 13],
    ['minimum', 6.5],
    ['requestSize', 0],
    ['requestSize', -1],
    ['requestSize', 31],
    ['requestSize', 8.5],
    ['refillThreshold', -1],
    ['refillThreshold', 16],
    ['refillThreshold', 2.5],
    ['target', NaN],
    ['minimum', NaN],
    ['requestSize', Infinity],
    ['refillThreshold', -Infinity],
  ];

  test.each(invalidValues)(
    'rejects invalid %s=%s without replacing the policy',
    (field, value) => {
      setRadioInfiniteRefillPolicy('balanced', customPolicy);

      const previous = getRadioInfiniteRefillPolicy('balanced');

      expect(() =>
        setRadioInfiniteRefillPolicy('balanced', {
          ...customPolicy,
          [field]: value,
        }),
      ).toThrow(RangeError);

      expect(getRadioInfiniteRefillPolicy('balanced')).toBe(
        previous,
      );
    },
  );

  test('rejects a minimum above a newly reduced target', () => {
    expect(() =>
      setRadioInfiniteRefillPolicy('balanced', {
        ...customPolicy,
        target: 5,
      }),
    ).toThrow(RangeError);

    expect(getRadioInfiniteRefillPolicy('balanced')).toBe(
      RADIO_INFINITE_REFILL_POLICIES.balanced,
    );
  });

  test.each(['unknown', '', '__proto__', 'constructor'])(
    'rejects invalid style identifier %s',
    (value) => {
      const style = value as RadioInfiniteProgressionStyle;

      expect(() => setRadioInfiniteProgressionStyle(style))
        .toThrow(RangeError);

      expect(() => getRadioInfiniteRefillPolicy(style))
        .toThrow(RangeError);

      expect(() =>
        setRadioInfiniteRefillPolicy(style, customPolicy),
      ).toThrow(RangeError);

      expect(() => resetRadioInfiniteRefillPolicy(style))
        .toThrow(RangeError);

      expect(getRadioInfiniteProgressionStyle()).toBe('balanced');
    },
  );
});

describe('Shared progression policy bounds (#99)', () => {
  test.each([
    { target: 0, minimum: 0 },
    { target: -1, minimum: -1 },
    { target: 31, minimum: 31 },
    { target: NaN, minimum: NaN },
    { target: Infinity, minimum: Infinity },
    { target: 5.5, minimum: 5.5 },
    { target: 1, minimum: NaN },
    { target: 1, minimum: -Infinity },
  ])(
    'rejects simultaneously malformed target/minimum values %j',
    (values) => {
      setRadioInfiniteRefillPolicy('balanced', customPolicy);

      const previous = getRadioInfiniteRefillPolicy('balanced');

      expect(() =>
        setRadioInfiniteRefillPolicy('balanced', {
          ...customPolicy,
          ...values,
        }),
      ).toThrow(RangeError);

      expect(getRadioInfiniteRefillPolicy('balanced')).toBe(previous);
    },
  );

  test.each([
    'target',
    'minimum',
    'requestSize',
    'refillThreshold',
  ] as const)(
    'rejects a missing %s without replacing the policy',
    (field) => {
      setRadioInfiniteRefillPolicy('balanced', customPolicy);

      const previous = getRadioInfiniteRefillPolicy('balanced');
      const incomplete: Partial<RadioInfiniteRefillPolicy> = {
        ...customPolicy,
      };

      const malformed = { ...incomplete, [field]: undefined };

      expect(() =>
        setRadioInfiniteRefillPolicy(
          'balanced',
          malformed as RadioInfiniteRefillPolicy,
        ),
      ).toThrow(RangeError);

      expect(getRadioInfiniteRefillPolicy('balanced')).toBe(previous);
    },
  );
});


describe('Primary Seed lifespan policy integration', () => {
  test.each(styles)('retains the factory lifespan for %s', (style) => {
    expect(getRadioInfiniteRefillPolicy(style)).toMatchObject({
      primarySeedBase: 4,
      primarySeedVarianceEnabled: true,
      primarySeedVarianceAmount: 1,
      primarySeedVarianceType: 'BOTH',
    });
  });

  test.each(styles)('supports independent lifespan settings for %s', (style) => {
    const custom = {
      ...getRadioInfiniteRefillPolicy(style),
      primarySeedBase: 5,
      primarySeedVarianceEnabled: false,
      primarySeedVarianceAmount: 3,
      primarySeedVarianceType: 'HIGHER' as const,
    };

    setRadioInfiniteRefillPolicy(style, custom);

    expect(getRadioInfiniteRefillPolicy(style)).toEqual(custom);
    expect(Object.isFrozen(getRadioInfiniteRefillPolicy(style))).toBe(true);

    for (const other of styles) {
      if (other !== style) {
        expect(getRadioInfiniteRefillPolicy(other)).toBe(
          RADIO_INFINITE_REFILL_POLICIES[other],
        );
      }
    }

    resetRadioInfiniteRefillPolicy(style);

    expect(getRadioInfiniteRefillPolicy(style)).toBe(
      RADIO_INFINITE_REFILL_POLICIES[style],
    );
  });

  test('preserves hidden variance values and immutable snapshots', () => {
    const custom = {
      ...getRadioInfiniteRefillPolicy('balanced'),
      primarySeedBase: 2,
      primarySeedVarianceAmount: 5,
      primarySeedVarianceType: 'LOWER' as const,
    };

    setRadioInfiniteRefillPolicy('balanced', custom);
    const snapshot = getRadioInfiniteRefillPolicy('balanced');

    setRadioInfiniteRefillPolicy('balanced', {
      ...snapshot,
      primarySeedVarianceEnabled: false,
    });

    expect(snapshot).toEqual(custom);
    expect(getRadioInfiniteRefillPolicy('balanced')).toEqual({
      ...custom,
      primarySeedVarianceEnabled: false,
    });

    resetAllRadioInfiniteRefillPolicies();

    expect(getRadioInfiniteRefillPolicy('balanced')).toBe(
      RADIO_INFINITE_REFILL_POLICIES.balanced,
    );
    expect(snapshot).toEqual(custom);
  });

  test.each([
    { primarySeedBase: 0 },
    { primarySeedBase: 6 },
    { primarySeedVarianceAmount: 0 },
    { primarySeedVarianceAmount: 6 },
    { primarySeedVarianceEnabled: 'true' },
    { primarySeedVarianceType: 'UNKNOWN' },
  ])('rejects malformed lifespan settings %j', (invalid) => {
    const previous = getRadioInfiniteRefillPolicy('balanced');

    expect(() =>
      setRadioInfiniteRefillPolicy('balanced', {
        ...previous,
        ...invalid,
      } as RadioInfiniteRefillPolicy),
    ).toThrow();

    expect(getRadioInfiniteRefillPolicy('balanced')).toBe(previous);
  });
});
