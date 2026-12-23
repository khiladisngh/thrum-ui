"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { IconTrigger } from "@/registry/thrum/icons/icon";

export type IconSurface = "none" | "solid" | "frosted" | "liquid";
export type IconLook = "stroke" | "plate" | "duotone";
export type IconFrameSize = "sm" | "md" | "lg" | "xl";

export type IconFrameProps = ComponentProps<"span"> & {
  /** Frame material: `"none"` for bare iconography, `"solid"` for an opaque control tile, `"frosted"` for frosted glass, or `"liquid"` for refracting liquid glass. */
  surface?: IconSurface;
  /** Visual treatment of the icon inside the frame: `"stroke"`, `"plate"` (tinted engraved tile), or `"duotone"` (soft fill under stroke). */
  look?: IconLook;
  /** Frame dimensions and default child icon sizing. */
  size?: IconFrameSize;
  /** Circular frame following the theme's corner radius scale. */
  round?: boolean;
  /** Optional foreground colour override (any valid CSS colour). */
  tone?: string;
};

const SIZE: Record<IconFrameSize, string> = {
  sm: "size-8 [&_svg]:size-4",
  md: "size-10 [&_svg]:size-5",
  lg: "size-12 [&_svg]:size-6",
  xl: "size-16 [&_svg]:size-8",
};

const SURFACE_CLASS: Record<IconSurface, string> = {
  none: "border-transparent bg-transparent",
  solid: "border-border bg-card shadow-xs",
  frosted: "border-border bg-card",
  liquid: "border-border bg-card",
};

/**
 * Companion surface frame for Thrum icons: Solid, Frosted glass, or Liquid glass
 * paired with Stroke, Plate, or Duotone treatments. Emits `data-surface="control"` for Thrum's material system.
 */
export function IconFrame({
  surface = "solid",
  look = "stroke",
  size = "md",
  round = false,
  tone,
  className,
  style,
  children,
  ...props
}: IconFrameProps) {
  const mergedStyle: CSSProperties | undefined = tone ? { color: tone, ...style } : style;

  const frame = (
    <span
      data-slot="icon-frame"
      data-surface={surface === "none" ? undefined : "control"}
      data-icon-surface={surface}
      data-icon-look={look}
      style={mergedStyle}
      className={cn(
        "inline-grid shrink-0 place-items-center border text-foreground transition-colors duration-150 ease-out motion-reduce:transition-none",
        round ? "rounded-[calc(var(--radius)*9999)]" : "rounded-lg",
        SIZE[size],
        SURFACE_CLASS[surface],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );

  if (surface === "frosted" || surface === "liquid") {
    return (
      <span data-material={surface} className="inline-flex shrink-0">
        {frame}
      </span>
    );
  }

  return frame;
}

export type AnimatedIconProps = Omit<ComponentProps<"span">, "children"> & {
  /** Which interaction starts a replay cycle when clicking or hovering the wrapper. */
  trigger?: IconTrigger;
  /** Optional callback invoked when the wrapper triggers an animation cycle (for audio cues or telemetry). */
  onAnimate?: () => void;
  children: ReactNode;
};

/**
 * Opt-in client wrapper for click-to-replay cycles and `onAnimate` callbacks.
 * Keeps `icon.tsx` zero-dependency and server-component safe while allowing interactive replays and sound hooks.
 */
export function AnimatedIcon({ trigger = "click", onAnimate, className, onClick, onMouseEnter, children, ...props }: AnimatedIconProps) {
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const replay = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPlaying(false);
    window.requestAnimationFrame(() => {
      setPlaying(true);
      onAnimate?.();
      timerRef.current = window.setTimeout(() => {
        setPlaying(false);
        timerRef.current = null;
      }, 340);
    });
  }, [onAnimate]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <span
      data-slot="animated-icon"
      data-icon-playing={playing ? "true" : undefined}
      onClick={(event) => {
        if (trigger === "click") replay();
        onClick?.(event);
      }}
      onMouseEnter={(event) => {
        if (trigger === "hover") onAnimate?.();
        onMouseEnter?.(event);
      }}
      className={cn("inline-flex items-center justify-center", className)}
      {...props}
    >
      {children}
    </span>
  );
}
