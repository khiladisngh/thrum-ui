"use client";

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type CollapsibleProps = CollapsiblePrimitive.Root.Props & {
  /** Play a soft sound when the region opens or closes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * One region that a button shows and hides: more filters, the rest of a list, advanced settings.
 * `Collapsible` holds the state; `CollapsibleTrigger` toggles it; `CollapsibleContent` is the region.
 */
export function Collapsible({ sound = true, onOpenChange, className, ...props }: CollapsibleProps) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      onOpenChange={(open, details) => {
        if (sound) play(open ? "open" : "close");
        onOpenChange?.(open, details);
      }}
      className={className}
      {...props}
    />
  );
}

/**
 * The button that shows and hides the region. It is unstyled: give it `buttonClass()` from the button, or your own classes.
 * It carries `data-panel-open` while the region is open, for a chevron that turns.
 */
export function CollapsibleTrigger({ className, ...props }: CollapsiblePrimitive.Trigger.Props) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      className={cn("cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}

/** The region. Its height opens from 0 and closes back; a second press reverses it halfway. */
export function CollapsibleContent({ className, children, ...props }: Omit<CollapsiblePrimitive.Panel.Props, "className"> & { className?: string }) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      className={cn(
        "h-(--collapsible-panel-height) overflow-hidden",
        "transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
      )}
      {...props}
    >
      <div className={className}>{children}</div>
    </CollapsiblePrimitive.Panel>
  );
}
