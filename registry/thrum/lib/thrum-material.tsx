/**
 * Surface materials. The styling lives in the CSS this item adds to the project's stylesheet:
 * by default surfaces render solid, and setting `data-material="frosted"` on an ancestor
 * (usually `<html>`) turns every `[data-surface]` element into frosted glass.
 *
 * Root CSS variables tune frosted glass live:
 * - `--thrum-glass-transparency` (0% solid to 100% clear, default 45%)
 * - `--thrum-glass-fog` (backdrop blur radius in px, default 20px)
 */

export type Material = "solid" | "frosted";

/** The order a material switch cycles through. */
export const MATERIALS: readonly Material[] = ["solid", "frosted"];
