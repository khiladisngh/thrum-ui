"use client";

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type SeparatorProps = ComponentProps<"div"> & {
  /** The direction of the line. A vertical one takes the height of its row. */
  orientation?: "horizontal" | "vertical";
  /** A decorative line is hidden from screen readers. Set `false` where the line marks a real change of subject. */
  decorative?: boolean;
  /** Where the label sits on the line, when there is one. */
  align?: "center" | "start";
};

const LINE = "shrink-0 bg-foreground/20";

/**
 * A 1 pixel line between two parts of a view. With children it becomes a label set into the line.
 * A vertical separator takes the height of its row, so put it in a flex container.
 */
export function Separator({ orientation = "horizontal", decorative = true, align = "center", className, children, ...props }: SeparatorProps) {
  const vertical = orientation === "vertical";

  if (children === undefined || children === null || children === false) {
    return (
      <SeparatorPrimitive
        data-slot="separator"
        orientation={orientation}
        // A decorative line gives up the separator role the primitive sets.
        {...(decorative ? { role: "none", "aria-orientation": undefined } : {})}
        className={cn(LINE, vertical ? "w-px self-stretch" : "h-px w-full", className)}
        {...props}
      />
    );
  }

  // With a label the text is the content: a reader meets it in place, and the two lines are decoration.
  const line = cn(LINE, "flex-1", vertical ? "min-h-4 w-px" : "h-px min-w-4");
  return (
    <div
      data-slot="separator"
      data-orientation={orientation}
      className={cn("flex items-center gap-3 text-xs leading-4 text-muted-foreground", vertical ? "flex-col self-stretch" : "w-full", className)}
      {...props}
    >
      <span aria-hidden="true" className={cn(line, align === "start" && (vertical ? "max-h-4" : "max-w-4"))} />
      <span data-slot="separator-label" className="min-w-0 text-center">
        {children}
      </span>
      <span aria-hidden="true" className={line} />
    </div>
  );
}
