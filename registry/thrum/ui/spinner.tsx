"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type SpinnerSize = "sm" | "md" | "lg";

export type SpinnerProps = Omit<ComponentProps<"span">, "children"> & {
  /** `sm` is 16 pixels, `md` 20, `lg` 32. A `size-*` class in `className` sets any other size. */
  size?: SpinnerSize;
  /** What is being waited for. Screen readers announce it when the spinner appears; it is not drawn. */
  label?: string;
  /** Freeze the ring where it is. */
  paused?: boolean;
};

const SIZE: Record<SpinnerSize, string> = { sm: "size-4", md: "size-5", lg: "size-8" };

/**
 * A turning ring for a wait of unknown length. It takes the colour of the text around it.
 * It is a status region: a screen reader announces `label` when the spinner is added to the page.
 */
export function Spinner({ size = "md", label = "Loading", paused = false, className, ...props }: SpinnerProps) {
  return (
    <span data-slot="spinner" role="status" className={cn("inline-flex shrink-0 align-middle", SIZE[size], className)} {...props}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        aria-hidden="true"
        // Under reduced motion the ring stops turning and fades between full and half strength instead.
        // Important, because the reduced-motion animation is declared later and would start it again.
        className={cn("size-full animate-spin motion-reduce:animate-pulse", paused && "[animation-play-state:paused]!")}
      >
        <circle cx={12} cy={12} r={9} opacity={0.25} />
        <path d="M12 3a9 9 0 0 1 9 9" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
