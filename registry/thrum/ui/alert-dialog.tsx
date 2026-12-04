"use client";

import { createContext, useContext, useRef, type ComponentProps, type RefObject } from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { BUTTON_SURFACE, buttonClass, type ButtonVariant } from "@/registry/thrum/ui/button";

/** The Cancel button registers itself here, so the window can hand it the focus when it opens. */
const CancelRef = createContext<RefObject<HTMLButtonElement | null> | null>(null);

export type AlertDialogProps = AlertDialogPrimitive.Root.Props & {
  /** Play a soft sound when the dialog opens and when it closes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A dialog that interrupts with a question and waits for the answer: delete, discard, sign out everywhere.
 * A press outside does not close it; only its own buttons and Escape do. For anything that is not a
 * yes-or-no question, use a dialog.
 */
export function AlertDialog({ sound = true, onOpenChange, ...props }: AlertDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <CancelRef value={cancel}>
      <AlertDialogPrimitive.Root
        onOpenChange={(open, details) => {
          if (sound) play(open ? "open" : "close");
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </CancelRef>
  );
}

/** The button that opens the dialog. Style it with `buttonClass()` or pass a `Button` through `render`. */
export function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

/**
 * The window itself, with the veil behind it. It has no close button: the answer is one of its actions.
 * Focus starts on `AlertDialogCancel`, so Enter on a freshly opened dialog never destroys anything.
 */
export function AlertDialogContent({ className, initialFocus, ...props }: AlertDialogPrimitive.Popup.Props) {
  const cancel = useContext(CancelRef);
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop
        data-slot="alert-dialog-backdrop"
        className="fixed inset-0 z-50 bg-background/70 transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog"
        data-surface="floating"
        initialFocus={initialFocus ?? cancel ?? undefined}
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain rounded-lg border bg-popover p-5 text-popover-foreground shadow-lg outline-none",
          "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
          className,
        )}
        {...props}
      />
    </AlertDialogPrimitive.Portal>
  );
}

/** The question and its explanation. */
export function AlertDialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-dialog-header" className={cn("grid gap-1.5", className)} {...props} />;
}

/** The question: every alert dialog needs one. Screen readers announce it when the dialog opens. */
export function AlertDialogTitle({ className, ...props }: AlertDialogPrimitive.Title.Props) {
  return <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={cn("text-base leading-5 font-semibold", className)} {...props} />;
}

/** What the action does and whether it can be undone. It is read after the title. */
export function AlertDialogDescription({ className, ...props }: AlertDialogPrimitive.Description.Props) {
  return <AlertDialogPrimitive.Description data-slot="alert-dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

/** The two answers, right-aligned; stacked with the action on top on a phone. Put `AlertDialogCancel` first. */
export function AlertDialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-dialog-footer" className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

export type AlertDialogActionProps = AlertDialogPrimitive.Close.Props & {
  /** The button variant. Use `destructive` when the action deletes or cannot be undone. */
  variant?: ButtonVariant;
};

/** The button that goes ahead. Its `onClick` runs, then the dialog closes. */
export function AlertDialogAction({ variant = "primary", className, ...props }: AlertDialogActionProps) {
  return <AlertDialogPrimitive.Close data-slot="alert-dialog-action" data-surface={BUTTON_SURFACE[variant]} className={cn(buttonClass({ variant }), className)} {...props} />;
}

/** The button that backs out. It takes the focus when the dialog opens. */
export function AlertDialogCancel({ className, ...props }: AlertDialogPrimitive.Close.Props) {
  return <AlertDialogPrimitive.Close ref={useContext(CancelRef)} data-slot="alert-dialog-cancel" data-surface="control" className={cn(buttonClass({ variant: "outline" }), className)} {...props} />;
}
