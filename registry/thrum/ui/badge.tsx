"use client";

import type { ComponentProps, CSSProperties } from "react";

import { cn } from "@/lib/utils";
import { STATUS } from "@/registry/thrum/lib/thrum-chart";

export type BadgeVariant = "neutral" | "primary" | "outline" | "success" | "warning" | "destructive";
export type BadgeSize = "sm" | "md";

export type BadgeProps = ComponentProps<"span"> & {
  /** `neutral`, `primary` and `outline` set the weight. `success`, `warning` and `destructive` tint the badge with a status colour. */
  variant?: BadgeVariant;
  /** `sm` is 20 pixels tall, `md` is 24. */
  size?: BadgeSize;
  /** A 6 pixel dot before the text, in the status colour of the variant. */
  dot?: boolean;
  /** Count mode: the badge shows this number, and its children become a visually hidden unit ("unread"). */
  count?: number;
  /** In count mode, the highest number printed. Above it the badge reads "99+". */
  max?: number;
};

const BASE =
  "inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 rounded-[min(12px,calc(var(--radius)*1.5))] border border-transparent font-medium whitespace-nowrap tabular-nums";

// A status variant is the text colour on a 12% tint of the status colour over the card surface, inside a border of that colour.
// The words stay in the text colour, so they keep their contrast whatever the theme's status colours are.
const TONED =
  "border-[var(--badge-tone,currentColor)] bg-[color-mix(in_oklab,var(--badge-tone,currentColor)_12%,var(--card))] text-foreground";

const VARIANT: Record<BadgeVariant, string> = {
  neutral: "bg-secondary text-secondary-foreground",
  primary: "bg-primary text-primary-foreground",
  outline: "border-input bg-card text-card-foreground",
  success: TONED,
  warning: TONED,
  destructive: TONED,
};

const SIZE: Record<BadgeSize, string> = {
  sm: "h-5 min-w-5 px-1.5 text-[0.6875rem] leading-4",
  md: "h-6 min-w-6 px-2 text-xs leading-4",
};

const TONE: Partial<Record<BadgeVariant, string>> = { success: STATUS.ok, warning: STATUS.warn, destructive: STATUS.alarm };

/** The classes of a badge, for an element that is not one: a link that should look like a badge. Pair a status variant with `badgeStyle()`. */
export function badgeClass({ variant = "neutral", size = "md" }: { variant?: BadgeVariant; size?: BadgeSize } = {}): string {
  return cn(BASE, VARIANT[variant], SIZE[size]);
}

/** The status colour of a variant, as the style a status badge reads it from. `undefined` for the three plain variants. */
export function badgeStyle(variant: BadgeVariant = "neutral"): CSSProperties | undefined {
  const tone = TONE[variant];
  return tone ? ({ "--badge-tone": tone } as CSSProperties) : undefined;
}

/** A count as a badge prints it: whole, never negative, and "99+" once it passes `max`. */
export function formatCount(count: number, max = 99): string {
  const whole = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  return whole > max ? `${max}+` : String(whole);
}

/**
 * A small label for a status, a category or a count. It is a `<span>` and never takes focus.
 * A status variant adds colour only: the text has to say the state.
 */
export function Badge({ variant = "neutral", size = "md", dot = false, count, max = 99, className, style, children, ...props }: BadgeProps) {
  const counting = count !== undefined;
  const capped = counting && formatCount(count, max) !== String(count);
  return (
    <span data-slot="badge" data-surface={variant === "primary" ? "accent" : "control"} data-variant={variant} className={cn(badgeClass({ variant, size }), className)} style={{ ...badgeStyle(variant), ...style }} {...props}>
      {dot && <span data-slot="badge-dot" aria-hidden="true" className="size-1.5 flex-none rounded-full bg-[var(--badge-tone,currentColor)]" />}
      {counting ? (
        <>
          <span aria-hidden={capped || undefined}>{formatCount(count, max)}</span>
          {/* A screen reader hears the real number, then the unit. */}
          {(capped || children) && (
            <span className="sr-only">
              {capped && count} {children}
            </span>
          )}
        </>
      ) : (
        // Cut with an ellipsis when the container is narrower than the text; plain text stays reachable as a tooltip.
        <span className="min-w-0 truncate" title={typeof children === "string" ? children : undefined}>
          {children}
        </span>
      )}
    </span>
  );
}
