"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useMotionValue, useMotionValueEvent } from "motion/react";

import { cn } from "@/lib/utils";
import { formatValue } from "@/registry/thrum/lib/thrum-chart";
import { SPRING, useReducedMotion } from "@/registry/thrum/lib/thrum-motion";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type AnimatedNumberProps = {
  /** The number to show. Changing it rolls from the number on screen to the new one. */
  value: number;
  /**
   * Where the first roll starts, usually 0. When set, the number rolls up to `value` the first time
   * it scrolls into view. When left out, the number simply appears and only rolls when `value` changes.
   */
  from?: number;
  /** How the number is written. Example: `{ style: "currency", currency: "USD" }`. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Play a soft tone when a roll lands, if the visitor has sound on. */
  sound?: boolean;
  className?: string;
};

/**
 * A number that rolls to its value like a meter needle: quick, and it never overshoots.
 * While it rolls the element is as wide as the wider of the old and the new number, so it never runs over its neighbour.
 */
export function AnimatedNumber({ value, from, format, locale, sound = true, className }: AnimatedNumberProps) {
  const root = useRef<HTMLSpanElement>(null);
  const digits = useRef<HTMLSpanElement>(null);
  const held = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, { once: true });
  const current = useMotionValue(from ?? value);
  const say = (v: number) => formatValue(v, format, locale);
  const formatKey = (locale ?? "") + JSON.stringify(format ?? null);
  // Render the real value on SSR and Frame 0 so initial paint and reduced motion never flash a placeholder zero.
  const [firstText] = useState(() => say(value));

  // One DOM write per frame. No React render per frame.
  useMotionValueEvent(current, "change", (v) => {
    if (digits.current) digits.current.textContent = say(v);
  });

  // The first roll, up from `from`, is the entrance, and nothing plays on entrance. Later rolls are news.
  const entered = useRef(from === undefined);

  useEffect(() => {
    if (held.current) held.current.textContent = "";
    if (current.get() === value) {
      if (digits.current) digits.current.textContent = say(value);
      return;
    }
    // With reduced motion there is no roll to wait for: the value is there at once, on screen or not.
    if (reduced) {
      current.set(value);
      if (digits.current) digits.current.textContent = say(value);
      entered.current = true;
      return;
    }
    if (!inView) {
      if (digits.current) digits.current.textContent = say(value);
      return;
    }
    if (digits.current) digits.current.textContent = say(current.get());
    // Until the roll lands the box is as wide as the wider of the number on screen and the new one,
    // so a number that gets shorter never runs over what stands beside it.
    // Reserves width for the start and end values only; compact formats that briefly widen mid-roll (e.g. "999.9K" between "950K" and "1M") can set a min-width on the caller.
    if (held.current) held.current.textContent = say(current.get());
    const delta = Math.abs(value - current.get());
    const controls = animate(current, value, {
      ...SPRING.data,
      restDelta: Math.min(0.01, delta * 1e-4 || 0.01),
      onComplete: () => {
        current.set(value);
        if (digits.current) digits.current.textContent = say(value);
        if (held.current) held.current.textContent = "";
        if (sound && entered.current) play("countDone");
        entered.current = true;
      },
    });
    // Stopping keeps the number where it is, so an interrupted roll continues from there.
    return () => controls.stop();
    // `say` changes only when `formatKey` does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduced, sound, formatKey]);

  return (
    <span ref={root} data-slot="animated-number" className={cn("relative inline-block whitespace-nowrap tabular-nums", className)}>
      {/* Screen readers get the real value once. It is not a live region: a rolling number must not be read out. */}
      <span className="sr-only">{say(value)}</span>
      {/* Invisible copies hold the width: the final number, and during a roll the number it started from, in the same cell. */}
      <span aria-hidden="true" className="invisible inline-grid">
        <span className="[grid-area:1/1]">{say(value)}</span>
        <span ref={held} className="[grid-area:1/1]" />
      </span>
      {/* The rolling number, laid over that space. It follows the surrounding text alignment. */}
      <span ref={digits} aria-hidden="true" className="absolute inset-0" suppressHydrationWarning>
        {firstText}
      </span>
    </span>
  );
}
