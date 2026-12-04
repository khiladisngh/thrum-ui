"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { CircleCheckIcon } from "@/registry/thrum/icons/circle-check";
import { InfoIcon } from "@/registry/thrum/icons/info";
import { OctagonAlertIcon } from "@/registry/thrum/icons/octagon-alert";
import { TriangleAlertIcon } from "@/registry/thrum/icons/triangle-alert";
import { XIcon } from "@/registry/thrum/icons/x";
import { STATUS } from "@/registry/thrum/lib/thrum-chart";
import { play, type SoundName } from "@/registry/thrum/lib/thrum-sound";
import { IconButton } from "@/registry/thrum/ui/icon-button";

export type AlertVariant = "info" | "success" | "warning" | "destructive";

export type AlertProps = ComponentProps<"div"> & {
  /** What kind of message it is. Each variant has its own glyph as well as its own colour. */
  variant?: AlertVariant;
  /** Interrupt a screen reader: the `alert` role instead of `status`. Only for a message that needs action now. */
  urgent?: boolean;
  /** Replace the variant's glyph. `null` leaves the glyph out. */
  icon?: ReactNode;
  /** Show a close button. Pressing it hides the alert and calls `onDismiss`. */
  dismissible?: boolean;
  /** Called when the close button is pressed. */
  onDismiss?: () => void;
  /** The close button's name. */
  dismissLabel?: string;
  /** Play the success, warning or error sound once when the alert appears, if the visitor has sound on. Info is always silent. */
  sound?: boolean;
};

const GLYPH: Record<AlertVariant, ReactNode> = {
  info: <InfoIcon size={20} />,
  success: <CircleCheckIcon size={20} />,
  warning: <TriangleAlertIcon size={20} />,
  destructive: <OctagonAlertIcon size={20} />,
};

/** The glyph and edge colour of each variant. Info follows the text colour. */
const TONE: Record<AlertVariant, string> = {
  info: "var(--foreground)",
  success: STATUS.ok,
  warning: STATUS.warn,
  destructive: STATUS.alarm,
};

const CUE: Partial<Record<AlertVariant, SoundName>> = { success: "success", warning: "warn", destructive: "error" };

/**
 * A message in the flow of the page: a note, a confirmation, a warning, an error.
 * Put an `AlertTitle`, an `AlertDescription` and optionally `AlertActions` inside.
 * It is a status region: a screen reader reads it when it appears, without interrupting. Set `urgent` for an error that blocks work.
 */
export function Alert({
  variant = "info",
  urgent = false,
  icon,
  dismissible = false,
  onDismiss,
  dismissLabel = "Dismiss",
  sound = true,
  className,
  style,
  children,
  ...props
}: AlertProps) {
  const [shown, setShown] = useState(true);
  const cue = CUE[variant];

  // Silent on initial mount; plays only when variant changes interactively or sound is explicitly turned on.
  const mounted = useRef(false);
  const prev = useRef({ variant, sound });
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      prev.current = { variant, sound };
      return;
    }
    const changed = prev.current.variant !== variant || (!prev.current.sound && sound);
    prev.current = { variant, sound };
    if (changed && sound && cue) play(cue);
  }, [sound, variant, cue]);

  if (!shown) return null;
  const glyph = icon === undefined ? GLYPH[variant] : icon;
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      data-surface="panel"
      role={urgent ? "alert" : "status"}
      className={cn("@container flex w-full items-start gap-3 rounded-lg border bg-card p-3 text-sm text-card-foreground", className)}
      // The edge takes a little of the variant's colour; the glyph and the title carry the meaning.
      style={{ borderColor: `color-mix(in oklab, ${TONE[variant]} 45%, var(--border))`, ...style }}
      {...props}
    >
      {glyph !== null && (
        <span data-slot="alert-icon" aria-hidden="true" className="grid h-5 flex-none place-items-center [&_svg]:size-5" style={{ color: TONE[variant] }}>
          {glyph}
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-1">{children}</div>
      {dismissible && (
        <IconButton
          aria-label={dismissLabel}
          size="sm"
          className="-my-1 -me-1 text-muted-foreground"
          onClick={() => {
            setShown(false);
            onDismiss?.();
          }}
        >
          <XIcon />
        </IconButton>
      )}
    </div>
  );
}

/** The alert's headline: what happened, in a few words. */
export function AlertTitle({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("leading-5 font-semibold break-words", className)} {...props} />;
}

/** What it means and what to do, in the muted text colour. */
export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("leading-5 break-words text-muted-foreground [&_p+p]:mt-2", className)} {...props} />;
}

/** A row of buttons under the description. Use small buttons. In a narrow alert it also takes the room under the glyph and the close button. */
export function AlertActions({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-actions" className={cn("mt-2 flex flex-wrap items-center gap-2 @max-3xs:-ms-8 @max-3xs:-me-9", className)} {...props} />;
}
