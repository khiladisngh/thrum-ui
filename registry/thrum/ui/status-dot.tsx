"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { STATUS } from "@/registry/thrum/lib/thrum-chart";

export type StatusDotStatus = "ok" | "warning" | "critical" | "info" | "neutral" | "offline";

export type StatusDotProps = ComponentProps<"span"> & {
  /** The state the dot stands for. It sets the colour; `offline` is a hollow ring. */
  status?: StatusDotStatus;
  /** A ring that grows out of the dot and fades, every 1.6 seconds: for a state that is live right now. `offline` never pulses. */
  pulse?: boolean;
  /** Freeze the pulse where it is. */
  paused?: boolean;
};

const COLOR: Record<StatusDotStatus, string> = {
  ok: STATUS.ok,
  warning: STATUS.warn,
  critical: STATUS.alarm,
  info: STATUS.normal,
  neutral: "var(--muted-foreground)",
  offline: "var(--muted-foreground)",
};

/**
 * A dot before a word that names a state: "Operational", "Degraded", "Offline".
 * The dot is half as tall as the text and takes its size from it. The children are the label, and they are required:
 * without them, pass an `aria-label` and the dot becomes an image with that name.
 */
export function StatusDot({ status = "neutral", pulse = false, paused = false, className, children, ...props }: StatusDotProps) {
  const hollow = status === "offline";
  const bare = children === undefined || children === null;
  return (
    <span data-slot="status-dot" data-status={status} role={bare ? "img" : undefined} className={cn("inline-flex max-w-full items-start gap-[0.5em]", className)} {...props}>
      {/* One line tall, so the dot sits beside the first line of a label that wraps. */}
      <span aria-hidden="true" className="inline-flex h-[1lh] flex-none items-center" style={{ color: COLOR[status] }}>
        <span className="relative inline-flex size-[0.5em]">
          {pulse && !hollow && (
            <span
              data-slot="status-dot-pulse"
              // At rest, and under reduced motion, the ring is not drawn at all.
              className={cn(
                "absolute inset-0 rounded-full bg-current opacity-0 animate-[status-dot-pulse_1.6s_ease-out_infinite] motion-reduce:animate-none",
                paused && "[animation-play-state:paused]",
              )}
            />
          )}
          <span className={cn("relative size-full rounded-full", hollow ? "border-[0.125em] border-current" : "bg-current")} />
        </span>
      </span>
      {!bare && <span className="min-w-0">{children}</span>}
    </span>
  );
}
