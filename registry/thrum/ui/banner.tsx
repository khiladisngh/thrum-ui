"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { InfoIcon } from "@/registry/thrum/icons/info";
import { OctagonAlertIcon } from "@/registry/thrum/icons/octagon-alert";
import { TriangleAlertIcon } from "@/registry/thrum/icons/triangle-alert";
import { XIcon } from "@/registry/thrum/icons/x";
import { STATUS } from "@/registry/thrum/lib/thrum-chart";
import { play, type SoundName } from "@/registry/thrum/lib/thrum-sound";
import { IconButton } from "@/registry/thrum/ui/icon-button";

export type BannerVariant = "neutral" | "info" | "warning" | "destructive";

export type BannerProps = Omit<ComponentProps<"div">, "children"> & {
  /** What kind of announcement it is. Info, warning and destructive add a glyph of their own. */
  variant?: BannerVariant;
  /** Whether it is shown, when the parent holds the state. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it starts shown, when the banner holds its own state. */
  defaultOpen?: boolean;
  /** Called with `false` when the close button is pressed. Store the dismissal here to remember it. */
  onOpenChange?: (open: boolean) => void;
  /** Show the close button. */
  dismissible?: boolean;
  /** The close button's name. */
  dismissLabel?: string;
  /** Stick to the top of the scrolling container while the page scrolls under it. */
  sticky?: boolean;
  /** Frame the banner with rounded corners and a full border, for inset or floating placement. */
  framed?: boolean;
  /** Replace the variant's glyph. `null` leaves it out. */
  icon?: ReactNode;
  /** Play a warning or error cue when the banner opens or transitions into a warning/destructive state interactively, if sound is on. */
  sound?: boolean;
  /** The message and its action: a `BannerContent` and a `BannerAction`. */
  children?: ReactNode;
};

const GLYPH: Record<BannerVariant, ReactNode> = {
  neutral: null,
  info: <InfoIcon size={16} />,
  warning: <TriangleAlertIcon size={16} />,
  destructive: <OctagonAlertIcon size={16} />,
};

const TONE: Record<BannerVariant, string> = {
  neutral: "var(--border)",
  info: "var(--foreground)",
  warning: STATUS.warn,
  destructive: STATUS.alarm,
};

const CUE: Partial<Record<BannerVariant, SoundName>> = { warning: "warn", destructive: "error" };

/**
 * A bar across the top of a page or an app for something that concerns all of it: maintenance, a trial ending, an outage.
 * It is a landmark region named "Announcement" (change it with `aria-label`). On dismissal its height folds to nothing.
 * The banner keeps no memory of being dismissed: store that in `onOpenChange` and pass `open`.
 */
export function Banner({
  variant = "neutral",
  open,
  defaultOpen = true,
  onOpenChange,
  dismissible = true,
  dismissLabel = "Dismiss",
  sticky = false,
  framed = false,
  icon,
  sound = true,
  className,
  children,
  "aria-label": ariaLabel = "Announcement",
  ...props
}: BannerProps) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const glyph = icon === undefined ? GLYPH[variant] : icon;

  // Silent on initial mount; plays warning/error cues only on interactive open or variant transitions.
  const mounted = useRef(false);
  const prev = useRef({ shown, variant });
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      prev.current = { shown, variant };
      return;
    }
    const opened = !prev.current.shown && shown;
    const changed = shown && prev.current.variant !== variant;
    prev.current = { shown, variant };
    const cue = CUE[variant];
    if (sound && cue && (opened || changed)) play(cue);
  }, [sound, shown, variant]);

  return (
    <div
      data-slot="banner"
      data-variant={variant}
      data-state={shown ? "open" : "closed"}
      role="region"
      aria-label={ariaLabel}
      // Folds its height through the grid row, then turns invisible so nothing inside can take the focus.
      className={cn(
        "grid w-full transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none",
        shown ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        sticky && "sticky top-0 z-40",
        className,
      )}
      {...props}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          data-surface="panel"
          className={cn(
            "flex items-start gap-3 bg-card px-4 py-2 text-sm text-card-foreground",
            framed ? "rounded-lg border" : "border-b",
          )}
          style={{ borderColor: `color-mix(in oklab, ${TONE[variant]} 50%, var(--border))` }}
        >
          {glyph !== null && (
            <span aria-hidden="true" className="grid h-7 flex-none place-items-center [&_svg]:size-4" style={{ color: TONE[variant] }}>
              {glyph}
            </span>
          )}
          {/* Message and action wrap below one another on a phone; the close button keeps its own column. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">{children}</div>
          {dismissible && (
            <IconButton
              aria-label={dismissLabel}
              size="sm"
              className="-me-2 text-muted-foreground"
              onClick={() => {
                setOwn(false);
                onOpenChange?.(false);
              }}
            >
              <XIcon />
            </IconButton>
          )}
        </div>
      </div>
    </div>
  );
}

/** The message. Put an inline link in it with `Link` or `linkClass()`. */
export function BannerContent({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="banner-content" className={cn("min-w-0 py-1 leading-5 break-words", className)} {...props} />;
}

/** The one action: a small button or a link styled as one. */
export function BannerAction({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="banner-action" className={cn("flex flex-none items-center gap-2", className)} {...props} />;
}
