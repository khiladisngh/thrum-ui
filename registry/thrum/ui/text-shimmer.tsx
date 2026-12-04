"use client";

import type { ComponentProps, CSSProperties } from "react";

import { cn } from "@/lib/utils";

export type TextShimmerProps = ComponentProps<"span"> & {
  /** Seconds for one pass of the light band across the text. */
  duration?: number;
  /** The width of the band, as a share of the text's width, from 0.1 to 1. */
  spread?: number;
  /** Pause the sweep and hold a soft resting shimmer sheen across the centre of the text. */
  paused?: boolean;
};

/**
 * Text with a band of light that travels across it, for loading and "thinking" labels: "Generating summary", "Searching".
 * The text keeps its own colour at every moment; the band is a copy of the text in the foreground colour, hidden from
 * screen readers, so the words are read once and their contrast never drops. Under reduced motion the text is still.
 */
export function TextShimmer({ duration = 2, spread = 0.5, paused = false, className, style, children, ...props }: TextShimmerProps) {
  const band = Math.min(1, Math.max(0.1, spread));
  return (
    <span
      data-slot="text-shimmer"
      className={cn("relative inline-block text-muted-foreground", className)}
      // The gradient is three times as wide as the text, so its centre (the band) starts and ends off the text.
      // Half the band, in percent of that gradient: a band as wide as the text is a sixth of it either side of the centre.
      style={{ "--text-shimmer-band": `${(band * 100) / 6}%`, ...style } as CSSProperties}
      {...props}
    >
      {children}
      {paused && (
        <span
          aria-hidden="true"
          inert
          data-slot="text-shimmer-rest"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_calc(50%-var(--text-shimmer-band)),var(--foreground)_50%,transparent_calc(50%+var(--text-shimmer-band)))] bg-[length:220%_100%] bg-[position:50%_0] bg-no-repeat bg-clip-text text-transparent select-none motion-reduce:hidden"
        >
          {children}
        </span>
      )}
      <span
        aria-hidden="true"
        inert
        data-slot="text-shimmer-band"
        className={cn(
          "pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_calc(50%-var(--text-shimmer-band)),var(--foreground)_50%,transparent_calc(50%+var(--text-shimmer-band)))] bg-[length:300%_100%] bg-[position:100%_0] bg-no-repeat bg-clip-text text-transparent select-none",
          "animate-[text-shimmer-sweep_2s_linear_infinite] motion-reduce:hidden",
          paused && "opacity-0 [animation-play-state:paused]",
        )}
        style={{ animationDuration: `${Math.max(0.1, duration)}s` }}
      >
        {children}
      </span>
    </span>
  );
}
