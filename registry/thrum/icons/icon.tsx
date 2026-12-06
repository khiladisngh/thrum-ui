import type { ComponentProps, CSSProperties } from "react";

export type IconMotionPreset = "draw" | "nudge" | "pulse" | "ring" | "spin";
export type IconAnimate = boolean | "auto" | IconMotionPreset;
export type IconTrigger = "hover" | "click" | "mount" | "loop";

export type IconProps = ComponentProps<"svg"> & {
  /** Width and height. A number is pixels; a string is any CSS length. */
  size?: number | string;
  /** Stroke width in viewBox units. 1.5 is one pixel when the icon is 16 pixels wide. */
  strokeWidth?: number;
  /** Keeps the stroke `strokeWidth` pixels wide at any size. Needs a numeric `size`. */
  absoluteStrokeWidth?: boolean;
  /** An accessible name. With it the icon is an image; without it the icon is hidden from assistive technology. */
  title?: string;
  /** Opt-in CSS motion preset. `true` or `"auto"` resolves to the icon's curated preset (or `"pulse"` fallback). */
  animate?: IconAnimate;
  /** When the CSS motion plays. Defaults to `"hover"` when `animate` is set. */
  trigger?: IconTrigger;
  /** Programmatically plays a one-shot animation cycle without inline styles. */
  playing?: boolean;
  /** Curated default preset supplied by generated icon components for `animate="auto"` and `animate={true}`. */
  defaultAnimate?: IconMotionPreset;
  /** Curated multi-part choreography token supplied by generated icon components. */
  motionChoreography?: string;
};

const PART_CHOREOS = new Set([
  "tray-down",
  "tray-up",
  "cloud-down",
  "cloud-up",
  "frame-nudge-ne",
  "frame-nudge-right",
  "lid-lift",
  "shackle-lift",
  "needle-sweep",
  "split-apart",
  "search-peek",
]);

const CHOREO_VARS: Record<string, Record<string, string>> = {
  "nudge-left": { "--inx": "-2.25px" },
  "nudge-up": { "--inx": "0px", "--iny": "-2.25px" },
  "nudge-down": { "--inx": "0px", "--iny": "2.25px" },
  "nudge-ne": { "--inx": "1.75px", "--iny": "-1.75px" },
  "nudge-nw": { "--inx": "-1.75px", "--iny": "-1.75px" },
  "nudge-se": { "--inx": "1.75px", "--iny": "1.75px" },
  "nudge-sw": { "--inx": "-1.75px", "--iny": "1.75px" },
  "tray-down": { "--inx": "0px", "--iny": "2px" },
  "tray-up": { "--inx": "0px", "--iny": "-2px" },
  "cloud-down": { "--inx": "0px", "--iny": "2px" },
  "cloud-up": { "--inx": "0px", "--iny": "-2px" },
  "frame-nudge-ne": { "--inx": "1.5px", "--iny": "-1.5px" },
  "frame-nudge-right": { "--inx": "2px", "--iny": "0px" },
  "shackle-lift": { "--inx": "0px", "--iny": "-1.75px" },
};

/**
 * The base of every icon: a 24 by 24 drawing in the current text colour, with square stroke ends and mitred corners.
 * An icon is decoration unless it has a `title` or a label. Name the button or link around it, not the icon.
 * Pass `strokeLinejoin="round"` and `strokeLinecap="round"` for a softer set, or `animate` for opt-in CSS motion.
 */
export function Icon({
  size = 24,
  strokeWidth = 1.5,
  absoluteStrokeWidth = false,
  title,
  animate,
  trigger,
  playing = false,
  defaultAnimate,
  motionChoreography,
  style,
  children,
  ...props
}: IconProps) {
  const labelled = Boolean(title || props["aria-label"] || props["aria-labelledby"]);
  const resolvedPreset: IconMotionPreset | undefined =
    animate === true || animate === "auto"
      ? (defaultAnimate ?? "pulse")
      : typeof animate === "string"
        ? animate
        : undefined;
  const resolvedTrigger: IconTrigger | undefined = resolvedPreset ? (trigger ?? "hover") : undefined;
  const resolvedChoreo =
    resolvedPreset && motionChoreography && (animate === true || animate === "auto" || animate === defaultAnimate)
      ? motionChoreography
      : undefined;

  let motionVars: Record<string, string> | undefined;
  if (resolvedChoreo && resolvedChoreo in CHOREO_VARS) {
    motionVars = CHOREO_VARS[resolvedChoreo];
  } else if (resolvedChoreo === "spin-ccw") {
    motionVars = { "--isd": resolvedTrigger === "loop" ? "-360deg" : "-180deg" };
  }
  const mergedStyle: CSSProperties | undefined = motionVars ? ({ ...motionVars, ...style } as CSSProperties) : style;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={absoluteStrokeWidth && typeof size === "number" ? (strokeWidth * 24) / size : strokeWidth}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      data-slot="icon"
      data-icon-animate={resolvedPreset}
      data-icon-trigger={resolvedTrigger}
      data-icon-choreo={resolvedChoreo}
      data-icon-parts={resolvedChoreo && PART_CHOREOS.has(resolvedChoreo) ? "" : undefined}
      data-icon-playing={resolvedPreset && playing ? "true" : undefined}
      aria-hidden={labelled ? undefined : true}
      role={labelled ? "img" : undefined}
      style={mergedStyle}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}
