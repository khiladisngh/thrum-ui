"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type InputProps = ComponentProps<"input">;

/**
 * A one-line text field. It is a native `<input>`: give it a `<label>`, a `name`, the right `type` and `autoComplete`.
 * Mark a wrong value with `aria-invalid` and the border says so.
 */
export function Input({ type = "text", className, ...props }: InputProps) {
  return (
    <input
      data-slot="input" data-surface="control"
      type={type}
      className={cn(
        // 16px text on phones: anything smaller makes iOS zoom the page when the field takes focus.
        "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2.5 text-base text-foreground placeholder:text-muted-foreground md:text-sm",
        "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
