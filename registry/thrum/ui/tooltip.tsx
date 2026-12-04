"use client";

import { createContext, useContext, useId, useState } from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";

import { cn } from "@/lib/utils";

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipAlign = "start" | "center" | "end";

/** How long the pointer rests on a trigger before its hint shows, in ms. */
const DELAY = 400;

const Grouped = createContext(false);
/** The hint's id while it is open, so the trigger can point at it as its description. */
const OpenHint = createContext<{ id: string; open: boolean } | null>(null);

export type TooltipProviderProps = TooltipPrimitive.Provider.Props;

/**
 * Groups the tooltips inside it: once one has shown, the next one shows at once instead of after the delay,
 * so a reader can sweep along a toolbar. Put one around the app, or around each toolbar.
 */
export function TooltipProvider({ delay = DELAY, ...props }: TooltipProviderProps) {
  return (
    <Grouped value={true}>
      <TooltipPrimitive.Provider delay={delay} {...props} />
    </Grouped>
  );
}

export type TooltipProps = TooltipPrimitive.Root.Props;

/**
 * A short text hint for the control it belongs to, shown on hover and on keyboard focus.
 * It never holds a link or a button: the pointer cannot be relied on to reach it. Use a popover for that.
 */
export function Tooltip({ onOpenChange, ...props }: TooltipProps) {
  const grouped = useContext(Grouped);
  const id = useId();
  // A copy of the open state, only to tell the trigger when its description exists.
  const [shown, setShown] = useState(props.defaultOpen ?? false);
  const root = (
    <OpenHint value={{ id, open: props.open ?? shown }}>
      <TooltipPrimitive.Root
        onOpenChange={(open, details) => {
          onOpenChange?.(open, details);
          if (!details.isCanceled) setShown(open);
        }}
        {...props}
      />
    </OpenHint>
  );
  // A tooltip outside any provider still waits the same 400 ms.
  return grouped ? root : <TooltipPrimitive.Provider delay={DELAY}>{root}</TooltipPrimitive.Provider>;
}

/**
 * The control the hint describes. It renders a button; pass your own control through `render`.
 * The control keeps its own name: the hint is added as its description while it shows.
 */
export function TooltipTrigger(props: TooltipPrimitive.Trigger.Props) {
  const hint = useContext(OpenHint);
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" aria-describedby={hint?.open ? hint.id : undefined} {...props} />;
}

export type TooltipContentProps = TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, "alignOffset" | "collisionPadding"> & {
    /** The side of the trigger the hint shows on. It flips to the opposite side when there is no room. */
    side?: TooltipSide;
    /** How the hint lines up with the trigger along that side. */
    align?: TooltipAlign;
    /** The gap between the trigger and the hint, in pixels. The default is 6, or 10 with an arrow. */
    sideOffset?: number;
    /** Draw a small arrow that points at the trigger. */
    arrow?: boolean;
  };

/**
 * The hint: plain text, 12 pixels, at most 240 pixels wide.
 * It is a floating surface, so it turns to glass when the page's material asks for it.
 */
export function TooltipContent({ side = "top", align = "center", sideOffset, alignOffset, collisionPadding = 8, arrow = false, className, children, ...props }: TooltipContentProps) {
  const hint = useContext(OpenHint);
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side={side} align={align} sideOffset={sideOffset ?? (arrow ? 10 : 6)} alignOffset={alignOffset} collisionPadding={collisionPadding} className="z-50">
        <TooltipPrimitive.Popup
          id={hint?.id}
          role="tooltip"
          data-slot="tooltip"
          data-surface="floating"
          className={cn(
            "w-max max-w-[min(15rem,var(--available-width))] origin-(--transform-origin) rounded-md border bg-popover px-2.5 py-2 text-xs leading-4 text-pretty text-popover-foreground shadow-md",
            "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-instant:transition-none motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {arrow && (
            // A square turned on its corner and cut along the hint's edge, so only the half outside shows. It takes the hint's own colour.
            <TooltipPrimitive.Arrow
              data-slot="tooltip-arrow"
              className={cn(
                "size-2.5 border bg-inherit [clip-path:polygon(0_0,100%_0,0_100%)]",
                "data-[side=bottom]:-top-1.5 data-[side=bottom]:rotate-45 data-[side=top]:-bottom-1.5 data-[side=top]:rotate-225",
                "data-[side=right]:-left-1.5 data-[side=right]:-rotate-45 data-[side=left]:-right-1.5 data-[side=left]:rotate-135",
              )}
            />
          )}
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}
