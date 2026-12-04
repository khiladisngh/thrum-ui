"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type LabelProps = ComponentProps<"label"> & {
  /** Adds an asterisk after the text, and the word "required" for screen readers. The control still needs its own `required` attribute. */
  required?: boolean;
};

/**
 * The caption of a control. It is a native `<label>`: link it with `htmlFor` and the control's `id`, or wrap the control in it.
 * It dims when the control before it is a disabled `peer`, or when an ancestor with the `group` class carries `data-disabled`.
 */
export function Label({ required = false, className, children, ...props }: LabelProps) {
  return (
    <label
      data-slot="label"
      className={cn(
        "text-sm leading-5 font-medium text-foreground [overflow-wrap:anywhere]",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50 group-data-disabled:cursor-not-allowed group-data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <>
          {/* The asterisk is for the eye and the word is for the ear: a screen reader hears "required", never "star". */}
          <span aria-hidden="true" className="ms-0.5 text-destructive">
            *
          </span>
          <span className="sr-only"> required</span>
        </>
      )}
    </label>
  );
}
