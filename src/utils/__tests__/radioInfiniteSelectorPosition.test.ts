import {
  getRadioInfiniteSelectorPosition,
  RI_SELECTOR_WIDTH,
  RI_SELECTOR_HEIGHT,
} from '../radioInfiniteSelectorPosition';

const portrait = { width: 400, height: 800 };

const insets = {
  top: 24,
  right: 0,
  bottom: 24,
  left: 0,
};

const anchor = {
  x: 340,
  y: 680,
  width: 28,
  height: 28,
};

describe('Radio Infinite selector positioning (#99)', () => {
  it('positions above and right-aligns with the originating button', () => {
    expect(
      getRadioInfiniteSelectorPosition(anchor, portrait, insets),
    ).toEqual({
      x: 368 - RI_SELECTOR_WIDTH,
      y: 680 - 8 - RI_SELECTOR_HEIGHT,
      width: RI_SELECTOR_WIDTH,
      height: RI_SELECTOR_HEIGHT,
    });
  });

  it('positions below when there is insufficient room above', () => {
    const result = getRadioInfiniteSelectorPosition(
      { ...anchor, y: 40 },
      portrait,
      insets,
    );

    expect(result?.y).toBe(76);
  });

  it('keeps the panel inside the left safe-area boundary', () => {
    const result = getRadioInfiniteSelectorPosition(
      { ...anchor, x: 10 },
      portrait,
      { ...insets, left: 20 },
    );

    expect(result?.x).toBe(28);
  });

  it('keeps the panel inside the right safe-area boundary', () => {
    const result = getRadioInfiniteSelectorPosition(
      { ...anchor, x: 380 },
      portrait,
      { ...insets, right: 20 },
    );

    expect(result?.x).toBe(400 - 20 - 8 - RI_SELECTOR_WIDTH);
  });

  it('supports a landscape viewport without layout-specific coordinates', () => {
    const result = getRadioInfiniteSelectorPosition(
      { ...anchor, x: 720, y: 260 },
      { width: 800, height: 400 },
      { top: 0, right: 32, bottom: 16, left: 32 },
    );

    expect(result).not.toBeNull();
    expect(result!.x).toBeGreaterThanOrEqual(40);
    expect(result!.x + result!.width).toBeLessThanOrEqual(760);
    expect(result!.y).toBeGreaterThanOrEqual(8);
    expect(result!.y + result!.height).toBeLessThanOrEqual(376);
  });

  it('keeps the panel visible when neither preferred position fits', () => {
    const result = getRadioInfiniteSelectorPosition(
      { x: 340, y: 50, width: 28, height: 28 },
      { width: 400, height: 130 },
      { top: 0, right: 0, bottom: 0, left: 0 },
    );

    expect(result).not.toBeNull();
    expect(result!.y).toBeGreaterThanOrEqual(8);
    expect(result!.y + result!.height).toBeLessThanOrEqual(122);
  });

  it('rejects a viewport too narrow for the five touch targets', () => {
    expect(
      getRadioInfiniteSelectorPosition(
        anchor,
        { width: 200, height: 800 },
        insets,
      ),
    ).toBeNull();
  });

  it('rejects a viewport too short for the panel', () => {
    expect(
      getRadioInfiniteSelectorPosition(
        anchor,
        { width: 400, height: 80 },
        insets,
      ),
    ).toBeNull();
  });
});
