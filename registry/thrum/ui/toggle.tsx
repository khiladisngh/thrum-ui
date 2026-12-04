"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type ToggleVariant = "default" | "outline";
export type ToggleSize = "sm" | "md" | "lg";

export type ToggleProps = TogglePrimitive.Props & {
  /** `default` has no frame until it is pressed. `outline` always shows its border. */
  variant?: ToggleVariant;
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. A toggle with only an icon is a square of that size. */
  size?: ToggleSize;
  /** Play a rising pair of clicks when it is pressed and a falling pair when it is released, if the visitor has sound on. */
  sound?: boolean;
};

const BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border font-medium whitespace-nowrap text-foreground select-none " +
  "transition-[background-color,border-color,color,scale] duration-150 ease-out motion-reduce:transition-none " +
  "hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] " +
  // Pressed is the primary fill with its own text colour: a filled box against an empty one, not a tint of the same box.
  "data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary/85 " +
  "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:active:scale-100";

const VARIANT: Record<ToggleVariant, string> = {
  default: "border-transparent",
  outline: "border-input bg-background",
};

const SIZE: Record<ToggleSize, string> = {
  // The icon's negative margin lets a toggle with only an icon come out square at the same padding a label gets.
  sm: "h-7 min-w-7 gap-1.5 px-2 text-xs [&_svg]:-mx-0.5 [&_svg]:size-3.5",
  md: "h-8 min-w-8 gap-2 px-2 text-sm [&_svg]:-mx-0.5 [&_svg]:size-4",
  lg: "h-10 min-w-10 gap-2.5 px-3 text-sm [&_svg]:-mx-1 [&_svg]:size-5",
};

/**
 * A button that stays pressed: bold, pinned, muted. It carries `aria-pressed`, so a screen reader says which state it is in.
 * Name it with its text, or with an `aria-label` when it holds only an icon. For a setting with a label beside it, use a switch.
 */
export function Toggle({ variant = "default", size = "md", sound = true, className, onPressedChange, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle" data-surface="control"
      onPressedChange={(pressed, details) => {
        if (sound) play(pressed ? "toggleOn" : "toggleOff");
        onPressedChange?.(pressed, details);
      }}
      className={cn(BASE, VARIANT[variant], SIZE[size], className)}
      {...props}
    />
  );
}
