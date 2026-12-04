"use client";

import { createContext, useContext } from "react";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { Toggle, type ToggleProps, type ToggleSize, type ToggleVariant } from "@/registry/thrum/ui/toggle";

type Look = { variant: ToggleVariant; size: ToggleSize };
const LookContext = createContext<Look>({ variant: "default", size: "md" });

export type ToggleGroupProps = ToggleGroupPrimitive.Props & {
  /** The look of every item. `default` keeps the items apart; `outline` joins them into one framed shape. */
  variant?: ToggleVariant;
  /** The size of every item: `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: ToggleSize;
  /** Play a soft click when the selection changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A set of toggles that share one value: one of them pressed at a time, or several with `multiple`.
 * The value is always a list of the pressed items' values. It is one tab stop, and the arrow keys move inside it.
 * Name the group with an `aria-label`.
 */
export function ToggleGroup({ variant = "default", size = "md", sound = true, className, onValueChange, ...props }: ToggleGroupProps) {
  return (
    <LookContext.Provider value={{ variant, size }}>
      <ToggleGroupPrimitive
        data-slot="toggle-group"
        onValueChange={(value, details) => {
          if (sound) play("select");
          onValueChange?.(value, details);
        }}
        className={cn(
          "inline-flex max-w-full data-[orientation=vertical]:flex-col",
          variant === "default"
            ? "flex-wrap gap-1"
            : // Joined: one frame, square inner corners, and each border laid over its neighbour's. The focused item comes to the front.
              // Items give way in a narrow container instead of pushing out of it.
              "[&>*]:min-w-0 [&>*]:shrink [&>*]:overflow-hidden [&>*]:rounded-none [&>*:focus-visible]:z-10 " +
                "data-[orientation=horizontal]:[&>*:first-child]:rounded-s-md data-[orientation=horizontal]:[&>*:last-child]:rounded-e-md data-[orientation=horizontal]:[&>*:not(:first-child)]:-ms-px " +
                "data-[orientation=vertical]:[&>*:first-child]:rounded-t-md data-[orientation=vertical]:[&>*:last-child]:rounded-b-md data-[orientation=vertical]:[&>*:not(:first-child)]:-mt-px " +
                // Two pressed neighbours keep a line between them, so they read as two items.
                "data-[orientation=horizontal]:[&>[data-pressed]+[data-pressed]]:border-s-primary-foreground/40 data-[orientation=vertical]:[&>[data-pressed]+[data-pressed]]:border-t-primary-foreground/40",
          className,
        )}
        {...props}
      />
    </LookContext.Provider>
  );
}

export type ToggleGroupItemProps = Omit<ToggleProps, "variant" | "size" | "sound" | "value"> & {
  /** What the group's value holds while this item is pressed. Unique within the group. */
  value: string;
};

/** One toggle of the group. It takes its look from the group. With only an icon inside, give it an `aria-label`. */
export function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  const { variant, size } = useContext(LookContext);
  // Silent: the group plays one sound for the change.
  return <Toggle data-slot="toggle-group-item" variant={variant} size={size} sound={false} className={className} {...props} />;
}
