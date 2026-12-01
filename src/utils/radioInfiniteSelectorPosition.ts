/** Anchored Radio Infinite selector geometry (#99). */

export interface SelectorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectorInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const RI_SELECTOR_OPTION_SIZE = 48;
export const RI_SELECTOR_PADDING = 4;
export const RI_SELECTOR_WIDTH =
  5 * RI_SELECTOR_OPTION_SIZE + 2 * RI_SELECTOR_PADDING;
export const RI_SELECTOR_HEIGHT =
  RI_SELECTOR_OPTION_SIZE + 2 * RI_SELECTOR_PADDING;

const EDGE_MARGIN = 8;
const ANCHOR_GAP = 8;

export function getRadioInfiniteSelectorPosition(
  anchor: SelectorRect,
  viewport: { width: number; height: number },
  insets: SelectorInsets,
): SelectorRect | null {
  const left = insets.left + EDGE_MARGIN;
  const right = viewport.width - insets.right - EDGE_MARGIN;
  const top = insets.top + EDGE_MARGIN;
  const bottom = viewport.height - insets.bottom - EDGE_MARGIN;

  // Do not present a clipped or unusable selector in an exceptionally
  // small window.
  if (
    right - left < RI_SELECTOR_WIDTH ||
    bottom - top < RI_SELECTOR_HEIGHT
  ) {
    return null;
  }

  // Right-align to the anchor where possible, then constrain to safe bounds.
  const preferredX =
    anchor.x + anchor.width - RI_SELECTOR_WIDTH;

  const x = Math.max(
    left,
    Math.min(preferredX, right - RI_SELECTOR_WIDTH),
  );

  const above =
    anchor.y - ANCHOR_GAP - RI_SELECTOR_HEIGHT;
  const below =
    anchor.y + anchor.height + ANCHOR_GAP;

  let y: number;

  if (above >= top) {
    y = above;
  } else if (below + RI_SELECTOR_HEIGHT <= bottom) {
    y = below;
  } else {
    // Last resort: keep the panel inside the available viewport.
    y = Math.max(top, Math.min(above, bottom - RI_SELECTOR_HEIGHT));
  }

  y = Math.max(top, Math.min(y, bottom - RI_SELECTOR_HEIGHT));

  return {
    x,
    y,
    width: RI_SELECTOR_WIDTH,
    height: RI_SELECTOR_HEIGHT,
  };
}
