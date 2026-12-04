"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { CheckIcon } from "@/registry/thrum/icons/check";
import { MinusIcon } from "@/registry/thrum/icons/minus";

export type CheckboxProps = CheckboxPrimitive.Root.Props & {
  /** `md` is a 16 pixel box, `lg` is 20. Both are a 24 pixel target. */
  size?: "md" | "lg";
  /** Play a short rising or falling pair of clicks when it changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A tick box for a choice that waits for a Save button, or one of several options that can all be on.
 * Name it with a `<label>` around it or an `aria-label`. `indeterminate` draws a dash: some, but not all, of what it stands for.
 */
export function Checkbox({ size = "md", sound = true, className, onCheckedChange, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox" data-surface="control"
      onCheckedChange={(checked, details) => {
        if (sound) play(checked ? "toggleOn" : "toggleOff");
        onCheckedChange?.(checked, details);
      }}
      className={cn(
        // The pseudo-element keeps both sizes a 24 pixel target.
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[min(var(--radius-sm),5px)] border border-input bg-background text-primary-foreground select-none after:absolute",
        "transition-[background-color,border-color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-checked:border-primary data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary",
        "aria-invalid:border-destructive data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:cursor-default",
        size === "lg" ? "size-5 after:-inset-0.5" : "size-4 after:-inset-1",
        className,
      )}
      {...props}
    >
      {/* Kept in the page so the mark can fade out as well as in. */}
      <CheckboxPrimitive.Indicator
        keepMounted
        className="group/mark flex transition-[opacity,scale] duration-150 ease-out data-unchecked:scale-50 data-unchecked:opacity-0 motion-reduce:transition-none"
      >
        {/* Drawn at 12 or 14 pixels, so the stroke is doubled to stay 1.5 pixels on screen. */}
        <CheckIcon size={size === "lg" ? 14 : 12} absoluteStrokeWidth={size !== "lg"} strokeWidth={size === "lg" ? 1.5 : 1.25} className="group-data-indeterminate/mark:hidden" />
        <MinusIcon size={size === "lg" ? 14 : 12} absoluteStrokeWidth={size !== "lg"} strokeWidth={size === "lg" ? 1.5 : 1.25} className="hidden group-data-indeterminate/mark:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
