"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type SwitchProps = SwitchPrimitive.Root.Props & {
  /** `sm` is 20 pixels tall, `md` is 24. */
  size?: "sm" | "md";
  /** Play a short rising or falling pair of clicks when it changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A switch for a setting that applies at once: on or off, nothing to submit.
 * Name it with a `<label>` around it or an `aria-label`. For a choice that waits for a Save button, use a checkbox.
 */
export function Switch({ size = "md", sound = true, className, onCheckedChange, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch" data-surface="control"
      onCheckedChange={(checked, details) => {
        if (sound) play(checked ? "toggleOn" : "toggleOff");
        onCheckedChange?.(checked, details);
      }}
      className={cn(
        // The pseudo-element keeps the small size a 24 pixel target.
        "relative inline-flex shrink-0 cursor-pointer items-center rounded-[calc(var(--radius)*9999)] border border-input bg-background p-px after:absolute after:-inset-0.5",
        "transition-[background-color,border-color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-checked:border-primary data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50",
        size === "sm" ? "h-5 w-9" : "h-6 w-11",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          // On and off differ in position and in colour, so the state never rests on colour alone.
          "block rounded-[calc(var(--radius)*9999)] bg-muted-foreground transition-[translate,background-color] duration-150 ease-out motion-reduce:transition-none data-checked:bg-primary-foreground",
          size === "sm" ? "size-4 data-checked:translate-x-4" : "size-5 data-checked:translate-x-5",
        )}
      />
    </SwitchPrimitive.Root>
  );
}
