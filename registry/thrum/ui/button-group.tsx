"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonGroupProps = ComponentProps<"div"> & {
  /** The direction the buttons run in. */
  orientation?: "horizontal" | "vertical";
};

/**
 * Joins related buttons into one shape: the outer corners stay round, the inner ones turn square, and neighbouring borders share one line.
 * It styles its direct children, so buttons, icon buttons and toggles all work, and so does anything else that is a single element.
 * Name it with an `aria-label`: it has the group role. Each button keeps its own tab stop.
 */
export function ButtonGroup({ orientation = "horizontal", className, ...props }: ButtonGroupProps) {
  return (
    <div
      data-slot="button-group"
      data-orientation={orientation}
      role="group"
      className={cn(
        // Buttons give way in a narrow container instead of pushing out of it: a label is cut at the button's padding.
        // The focused button comes to the front, so its ring is whole.
        "group/button-group inline-flex max-w-full [&>*]:min-w-0 [&>*]:shrink [&>*]:overflow-hidden [&>*]:rounded-none [&>*:focus-visible]:z-10 [&>*>span]:min-w-0 [&>*>span]:overflow-hidden",
        orientation === "horizontal"
          ? "[&>*:first-child]:rounded-s-md [&>*:last-child]:rounded-e-md [&>*:not(:first-child)]:-ms-px"
          : "flex-col [&>*:first-child]:rounded-t-md [&>*:last-child]:rounded-b-md [&>*:not(:first-child)]:-mt-px",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A one pixel line between two filled buttons, which have no border of their own to share: the split in a split button.
 * It is drawn over the seam in the page colour, so it adds no width. Outline buttons do not need it.
 */
export function ButtonGroupSeparator({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="button-group-separator"
      aria-hidden="true"
      className={cn("relative z-[1] w-px self-stretch bg-background group-data-[orientation=vertical]/button-group:h-px group-data-[orientation=vertical]/button-group:w-auto", className)}
      {...props}
    />
  );
}
