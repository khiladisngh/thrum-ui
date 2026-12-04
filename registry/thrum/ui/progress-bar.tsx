"use client";

import { useEffect, useRef } from "react";
import { motion, useInView } from "motion/react";

import { cn } from "@/lib/utils";
import { STATUS, formatValue } from "@/registry/thrum/lib/thrum-chart";
import { INSTANT, SPRING, useReducedMotion } from "@/registry/thrum/lib/thrum-motion";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { AnimatedNumber } from "@/registry/thrum/ui/animated-number";

export type ProgressBarProps = {
  /** The reading, in the unit of the scale. `null` means there is no reading yet. */
  value: number | null;
  /** What is in progress. Shown above the bar and read by screen readers. Example: "Upload". */
  label: string;
  /** The low end of the scale. A reading below it leaves the bar empty. */
  min?: number;
  /** The high end of the scale. A reading at or above it fills the bar and reads "Complete". */
  max?: number;
  /** How the value is written. Example: `{ style: "unit", unit: "percent" }`. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Play a two-note rise when the reading reaches `max`, if the visitor has sound on. */
  sound?: boolean;
  /** Size it with classes. The bar fills the width it is given. */
  className?: string;
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// A graduation under the track at every tenth of the scale. Both ends and the middle are longer.
const TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * A linear bar for one value on a fixed scale, with the value written beside it.
 * The fill grows to the reading and never passes it. Reaching the maximum lights a lamp beside the word "Complete".
 */
export function ProgressBar({ value, label, min = 0, max = 100, format, locale, sound = true, className }: ProgressBarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // The fill waits until the bar is on screen, so it grows together with the number's first roll.
  const inView = useInView(ref, { once: true });
  const say = (v: number) => formatValue(v, format, locale);

  const known = isNum(value);
  const span = max - min;
  // A reading past either end pins the fill at that end. The number still shows the real reading.
  const share = known && span > 0 ? Math.max(0, Math.min(1, (value - min) / span)) : 0;
  const done = known && span > 0 && value >= max;
  // With reduced motion there is no growth to wait for: the fill is there at once, on screen or not.
  const filled = inView || reduced ? share : 0;

  // One sound for a change that takes the reading up to the maximum. Never for the first reading, never on the way down.
  const before = useRef<boolean | null>(null);
  useEffect(() => {
    if (!known) return;
    if (sound && done && before.current === false) play("success");
    before.current = done;
  }, [known, done, sound]);

  return (
    <div
      ref={ref}
      data-slot="progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={known ? Math.max(min, Math.min(max, value)) : undefined}
      aria-valuetext={known ? `${say(value)}${done ? ", complete" : ""}` : "No data"}
      className={cn("w-full text-sm tabular-nums", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 text-[11px] leading-4 font-medium tracking-[0.08em] break-words text-muted-foreground uppercase">{label}</span>
        <span className="flex flex-none items-center gap-2">
          {/* The finished state is a lamp and a word, so it is never carried by the colour of the fill alone. */}
          {done && (
            <span className="inline-flex items-center gap-1.5 text-xs leading-4 font-medium">
              <span className="size-[7px] flex-none rounded-full" style={{ backgroundColor: STATUS.ok }} />
              Complete
            </span>
          )}
          <span className="inline-grid justify-items-end text-sm leading-4 font-medium whitespace-nowrap text-foreground">
            {/* Invisible copies of both ends of the scale hold the column width while the number rolls. */}
            <span aria-hidden="true" className="invisible [grid-area:1/1]">
              {say(min)}
            </span>
            <span aria-hidden="true" className="invisible [grid-area:1/1]">
              {say(max)}
            </span>
            <span className="[grid-area:1/1]">{known ? <AnimatedNumber value={value} from={min} format={format} locale={locale} sound={false} /> : formatValue(null)}</span>
          </span>
        </span>
      </div>
      <div className="mt-2">
        <div className="h-3 rounded-[min(var(--radius),3px)] border border-foreground/20 bg-foreground/12 p-0.5">
          <div className="h-full overflow-hidden rounded-[min(var(--radius),1px)]">
            {/* A full-width bar slid in from the left: only a transform moves, and the value end keeps its corners. */}
            <motion.div
              className="h-full rounded-r-[min(var(--radius),2px)]"
              style={{ backgroundColor: done ? STATUS.ok : STATUS.normal }}
              initial={reduced ? false : { x: "-100%" }}
              animate={{ x: `${Math.round((filled - 1) * 10000) / 100}%` }}
              transition={reduced ? INSTANT : SPRING.data}
            />
          </div>
        </div>
        {/* The scale. It is inset by the frame, so each graduation stands exactly where the fill ends at that tenth. */}
        <div aria-hidden="true" className="mx-[3px] mt-1 flex h-1.5 justify-between">
          {TICKS.map((tick) => (
            <span key={tick} className={cn("w-px", tick % 5 === 0 ? "h-full bg-foreground/55" : "h-1/2 bg-foreground/30")} />
          ))}
        </div>
      </div>
    </div>
  );
}
