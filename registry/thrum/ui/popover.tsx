"use client";

import type { ComponentProps } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

export type PopoverProps = PopoverPrimitive.Root.Props & {
  /** Play a soft sound when the panel opens and when it closes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A small panel that opens next to its trigger and holds anything: a few fields, details, a short list of actions.
 * The page stays usable around it; a press outside or Escape closes it. `Popover` holds the state,
 * `PopoverTrigger` opens it, `PopoverContent` is the panel.
 */
export function Popover({ sound = true, onOpenChange, ...props }: PopoverProps) {
  return (
    <PopoverPrimitive.Root
      onOpenChange={(open, details) => {
        if (sound) play(open ? "open" : "close");
        onOpenChange?.(open, details);
      }}
      {...props}
    />
  );
}

/** The button that opens the panel. Style it with `buttonClass()` or pass a `Button` through `render`. */
export function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

/** A button that closes the panel. */
export function PopoverClose(props: PopoverPrimitive.Close.Props) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}

export type PopoverContentProps = PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Positioner.Props, "alignOffset" | "collisionPadding" | "anchor"> & {
    /** The side of the trigger the panel opens on. It flips to the opposite side when there is no room. */
    side?: PopoverSide;
    /** How the panel lines up with the trigger along that side. */
    align?: PopoverAlign;
    /** The gap between the trigger and the panel, in pixels. The default is 4, or 10 with an arrow. */
    sideOffset?: number;
    /** Draw a small arrow that points at the trigger. */
    arrow?: boolean;
  };

/**
 * The panel. It is placed against the trigger, kept inside the screen, and is 288 pixels wide unless `className` says otherwise.
 * It is a floating surface, so it turns to glass when the page's material asks for it.
 */
export function PopoverContent({ side = "bottom", align = "center", sideOffset, alignOffset, collisionPadding = 8, anchor, arrow = false, className, children, ...props }: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset ?? (arrow ? 10 : 4)}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        anchor={anchor}
        className="z-50 outline-none"
      >
        <PopoverPrimitive.Popup
          data-slot="popover"
          data-surface="floating"
          className={cn(
            "grid w-72 max-w-(--available-width) origin-(--transform-origin) gap-3 rounded-lg border bg-popover p-4 text-sm text-popover-foreground shadow-md outline-none",
            "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {arrow && (
            // A square turned on its corner and cut along the panel's edge, so only the half outside the panel shows.
            // It takes the panel's own colour, glass included.
            <PopoverPrimitive.Arrow
              data-slot="popover-arrow"
              className={cn(
                "size-2.5 border bg-inherit [clip-path:polygon(0_0,100%_0,0_100%)]",
                "data-[side=bottom]:-top-1.5 data-[side=bottom]:rotate-45 data-[side=top]:-bottom-1.5 data-[side=top]:rotate-225",
                "data-[side=right]:-left-1.5 data-[side=right]:-rotate-45 data-[side=left]:-right-1.5 data-[side=left]:rotate-135",
              )}
            />
          )}
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

/** Title and description, set close together. */
export function PopoverHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="popover-header" className={cn("grid gap-1", className)} {...props} />;
}

/** The panel's name. Screen readers announce it when the panel opens. */
export function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return <PopoverPrimitive.Title data-slot="popover-title" className={cn("text-sm leading-5 font-semibold", className)} {...props} />;
}

export function PopoverDescription({ className, ...props }: PopoverPrimitive.Description.Props) {
  return <PopoverPrimitive.Description data-slot="popover-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}
