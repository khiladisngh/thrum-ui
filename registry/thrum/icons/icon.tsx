import type { ComponentProps } from "react";

export type IconProps = ComponentProps<"svg"> & {
  /** Width and height. A number is pixels; a string is any CSS length. */
  size?: number | string;
  /** Stroke width in viewBox units. 1.5 is one pixel when the icon is 16 pixels wide. */
  strokeWidth?: number;
  /** Keeps the stroke `strokeWidth` pixels wide at any size. Needs a numeric `size`. */
  absoluteStrokeWidth?: boolean;
  /** An accessible name. With it the icon is an image; without it the icon is hidden from assistive technology. */
  title?: string;
};

/**
 * The base of every icon: a 24 by 24 drawing in the current text colour, with square stroke ends and mitred corners.
 * An icon is decoration unless it has a `title` or a label. Name the button or link around it, not the icon.
 * Pass `strokeLinejoin="round"` and `strokeLinecap="round"` for a softer set.
 */
export function Icon({ size = 24, strokeWidth = 1.5, absoluteStrokeWidth = false, title, children, ...props }: IconProps) {
  const labelled = Boolean(title || props["aria-label"] || props["aria-labelledby"]);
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
      aria-hidden={labelled ? undefined : true}
      role={labelled ? "img" : undefined}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}
