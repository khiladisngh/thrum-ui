"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export type ButtonProps = ComponentProps<"button"> & {
  /** How much the button asks for attention. One `primary` per view. */
  variant?: ButtonVariant;
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. `icon` is a 32 pixel square for a single icon, and needs an `aria-label`. */
  size?: ButtonSize;
  /** Shows a spinner over the label and ignores presses. The button keeps its width, its name and the focus. */
  loading?: boolean;
};

const BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent font-medium whitespace-nowrap select-none " +
  "transition-[background-color,border-color,color,scale] duration-150 ease-out motion-reduce:transition-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:active:scale-100";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/85",
  secondary: "border-border/60 bg-secondary text-secondary-foreground hover:bg-secondary/70",
  outline: "border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-background hover:bg-destructive/85",
  link: "text-foreground underline underline-offset-4 hover:decoration-2",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-xs",
  md: "h-8 px-3 text-sm",
  lg: "h-10 px-4 text-sm",
  icon: "size-8 text-sm",
};

/** How each variant takes a glass material: coloured glass, clear glass, or none (a ghost and a link have no body). */
export const BUTTON_SURFACE: Record<ButtonVariant, "accent" | "control" | undefined> = {
  primary: "accent",
  destructive: "accent",
  secondary: "control",
  outline: "control",
  ghost: undefined,
  link: undefined,
};

/** The classes of a button, for an element that is not one: a link that should look like a button. */
export function buttonClass({ variant = "primary", size = "md" }: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cn(BASE, VARIANT[variant], SIZE[size]);
}

/**
 * A button. It is a native `<button>`, so forms, the keyboard and screen readers treat it as one.
 * While `loading` it stays focusable and says it is busy, so a reader does not lose their place.
 */
export function Button({ variant = "primary", size = "md", loading = false, type = "button", className, children, onClick, ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      data-surface={BUTTON_SURFACE[variant]}
      type={type}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      className={cn(buttonClass({ variant, size }), className)}
      onClick={(event) => {
        // Not `disabled`: that would drop the focus to the page in the middle of a submit.
        if (loading) event.preventDefault();
        else onClick?.(event);
      }}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 24 24" className="size-4 animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M12 3.75a8.25 8.25 0 1 0 8.25 8.25" />
          </svg>
        </span>
      )}
      <span className={cn("inline-flex items-center gap-2", loading && "opacity-0")}>{children}</span>
    </button>
  );
}
