"use client";

import type { ComponentProps } from "react";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type DrawerProps = DrawerPrimitive.Root.Props & {
  /** Play a soft sound when the drawer opens and when it closes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A panel that rises from the bottom of the screen and can be dragged back down: actions and short forms on a phone.
 * It holds the focus like a dialog. `snapPoints` lets it rest at several heights. `Drawer` holds the state,
 * `DrawerTrigger` opens it, `DrawerContent` is the panel.
 */
export function Drawer({ sound = true, onOpenChange, ...props }: DrawerProps) {
  return (
    <DrawerPrimitive.Root
      onOpenChange={(open, details) => {
        if (sound) play(open ? "open" : "close");
        onOpenChange?.(open, details);
      }}
      {...props}
    />
  );
}

/** The button that opens the drawer. Style it with `buttonClass()` or pass a `Button` through `render`. */
export function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

/** A button that closes the drawer. Every drawer needs one: dragging is not possible for everyone. */
export function DrawerClose(props: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

/**
 * The panel itself, with the veil behind it. It is as tall as its content, up to 85% of the screen, then it scrolls.
 * It follows the finger while it is dragged, and the veil fades with it. It is a floating surface, so it turns to
 * glass when the page's material asks for it.
 */
export function DrawerContent({ className, children, ...props }: DrawerPrimitive.Popup.Props) {
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Backdrop
        data-slot="drawer-backdrop"
        className="fixed inset-0 z-50 bg-background/70 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:transition-none motion-reduce:transition-none"
      />
      <DrawerPrimitive.Viewport data-slot="drawer-viewport" className="fixed inset-0 z-50 flex items-end justify-center">
        <DrawerPrimitive.Popup
          data-slot="drawer"
          data-surface="floating"
          className={cn(
            "flex max-h-[85dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-xl border border-b-0 bg-popover px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-popover-foreground outline-none",
            // The library reads the drawer's position from `transform`, so the slide uses it rather than `translate`.
            "[transform:translateY(calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y)))] transition-transform duration-200 ease-out",
            "data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)] data-swiping:select-none motion-reduce:transition-none",
            // A solid shadow carries the surface on below the screen edge, so pulling the drawer up past its place shows no gap.
            "shadow-[0_3rem_0_0_var(--popover)]",
            className,
          )}
          {...props}
        >
          {children}
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  );
}

/** The grab bar at the top. It is a hint for the hand, not a control: the whole drawer can be dragged. */
export function DrawerHandle({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="drawer-handle" aria-hidden="true" className={cn("mx-auto h-1 w-10 flex-none rounded-[calc(var(--radius)*9999)] bg-muted-foreground/50", className)} {...props} />;
}

/** Title and description. */
export function DrawerHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="drawer-header" className={cn("grid gap-1.5", className)} {...props} />;
}

/** The drawer's name: every drawer needs one. Screen readers announce it when the drawer opens. */
export function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return <DrawerPrimitive.Title data-slot="drawer-title" className={cn("text-base leading-5 font-semibold", className)} {...props} />;
}

export function DrawerDescription({ className, ...props }: DrawerPrimitive.Description.Props) {
  return <DrawerPrimitive.Description data-slot="drawer-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

/** The actions, stacked and as wide as the drawer, with the main action on top. */
export function DrawerFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="drawer-footer" className={cn("mt-auto flex flex-col gap-2", className)} {...props} />;
}
