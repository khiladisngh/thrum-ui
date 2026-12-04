// The arithmetic of resizable panels, kept free of React so it can be tested on its own.
// Sizes are percentages of the group and always add up to 100.

export type PanelLimits = {
  /** Smallest size in percent while open. */
  minSize: number;
  /** Largest size in percent. */
  maxSize: number;
  /** Whether the panel snaps shut when dragged below half its minimum. */
  collapsible: boolean;
  /** Size in percent when collapsed. */
  collapsedSize: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A size the panel may take: inside its limits, or its collapsed size when it is dragged below half its minimum. */
export function fitPanel(size: number, limits: PanelLimits): number {
  if (limits.collapsible && size < limits.minSize) return size < (limits.minSize + limits.collapsedSize) / 2 ? limits.collapsedSize : limits.minSize;
  return clamp(size, limits.minSize, limits.maxSize);
}

/** Whether a panel is at its collapsed size. */
export function isCollapsed(size: number, limits: PanelLimits): boolean {
  return limits.collapsible && Math.abs(size - limits.collapsedSize) < 0.01;
}

/**
 * The sizes after the handle between panel `index` and panel `index + 1` moves by `delta` percent.
 * Only those two panels change, and their sum stays the same. Each keeps its limits; when both cannot, the one after wins.
 */
// Moves only the two adjacent panels beside a handle; pushing further across neighbours would require a cascade.
export function moveHandle(sizes: readonly number[], limits: readonly PanelLimits[], index: number, delta: number): number[] {
  const before = index;
  const after = index + 1;
  if (after >= sizes.length) return [...sizes];
  const pair = sizes[before] + sizes[after];
  const first = fitPanel(sizes[before] + delta, limits[before]);
  const second = fitPanel(pair - first, limits[after]);
  const next = [...sizes];
  next[before] = round(pair - second);
  next[after] = round(second);
  return next;
}

/**
 * The starting sizes: each panel's `defaultSize`, and an equal share of what is left for the panels without one.
 * The result is scaled to add up to exactly 100.
 */
export function initialSizes(defaults: readonly (number | undefined)[]): number[] {
  if (defaults.length === 0) return [];
  const given = defaults.reduce<number>((sum, size) => sum + (size ?? 0), 0);
  const open = defaults.filter((size) => size === undefined).length;
  const share = open ? Math.max(0, 100 - given) / open : 0;
  const raw = defaults.map((size) => size ?? share);
  const total = raw.reduce((sum, size) => sum + size, 0) || 1;
  return raw.map((size) => round((size / total) * 100));
}

/** Two decimals: enough for a pixel on a 10 000 pixel wide group, and stable in the markup. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}
