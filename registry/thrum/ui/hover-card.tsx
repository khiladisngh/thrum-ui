"use client";

import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";

import { cn } from "@/lib/utils";

export type HoverCardSide = "top" | "right" | "bottom" | "left";
export type HoverCardAlign = "start" | "center" | "end";

export type HoverCardProps = PreviewCardPrimitive.Root.Props;

/**
 * A preview of what a link leads to, shown when the pointer rests on the link or the keyboard focuses it.
 * The card is an extra: everything in it must also be on the page the link opens, because touch screens never show it.
 */
export function HoverCard(props: HoverCardProps) {
  return <PreviewCardPrimitive.Root {...props} />;
}

/** The link. It is a real `<a>` and needs an `href`; the card opens after the pointer rests on it for 600 ms. */
export function HoverCardTrigger({ className, ...props }: PreviewCardPrimitive.Trigger.Props) {
  return (
    <PreviewCardPrimitive.Trigger
      data-slot="hover-card-trigger"
      className={cn(
        "rounded-sm font-medium text-foreground underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}

export type HoverCardContentProps = PreviewCardPrimitive.Popup.Props &
  Pick<PreviewCardPrimitive.Positioner.Props, "sideOffset" | "alignOffset" | "collisionPadding"> & {
    /** The side of the link the card opens on. It flips to the opposite side when there is no room. */
    side?: HoverCardSide;
    /** How the card lines up with the link along that side. */
    align?: HoverCardAlign;
  };

/**
 * The card. It is placed against the link, kept inside the screen, and is 256 pixels wide unless `className` says otherwise.
 * It is a floating surface, so it turns to glass when the page's material asks for it.
 */
export function HoverCardContent({ side = "bottom", align = "center", sideOffset = 6, alignOffset, collisionPadding = 8, className, ...props }: HoverCardContentProps) {
  return (
    <PreviewCardPrimitive.Portal>
      <PreviewCardPrimitive.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} collisionPadding={collisionPadding} className="z-50">
        <PreviewCardPrimitive.Popup
          data-slot="hover-card"
          data-surface="floating"
          className={cn(
            "w-64 max-w-(--available-width) origin-(--transform-origin) rounded-lg border bg-popover p-4 text-sm text-popover-foreground shadow-md outline-none",
            "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  );
}
