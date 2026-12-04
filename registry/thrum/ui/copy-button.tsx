"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { BUTTON_SURFACE, buttonClass, type ButtonVariant } from "@/registry/thrum/ui/button";
import { CheckIcon } from "@/registry/thrum/icons/check";
import { CopyIcon } from "@/registry/thrum/icons/copy";
import { XIcon } from "@/registry/thrum/icons/x";

export type CopyButtonState = "idle" | "copied" | "error";

export type CopyButtonProps = Omit<ComponentProps<"button">, "value"> & {
  /** The text that goes to the clipboard. */
  value: string;
  /** The button variant. */
  variant?: Exclude<ButtonVariant, "link">;
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. With no children the button is a square of that size. */
  size?: "sm" | "md" | "lg";
  /** How long the tick, or the cross, stays before the copy icon returns, in milliseconds. */
  timeout?: number;
  /** Called with the value once it is on the clipboard. */
  onCopied?: (value: string) => void;
  /** Called when the browser refuses the clipboard: no permission, or a page that is not served securely. */
  onCopyError?: (error: unknown) => void;
  /** What a screen reader hears after a copy. */
  copiedLabel?: string;
  /** What a screen reader hears when the copy was refused. */
  errorLabel?: string;
  /** Play the completion sound after a copy and the failure sound after a refusal, if the visitor has sound on. */
  sound?: boolean;
};

/** Without a label the button is a square. */
const SQUARE = { sm: "w-7 px-0", md: "w-8 px-0", lg: "w-10 px-0" } as const;

const ICONS: Record<CopyButtonState, typeof CopyIcon> = {
  idle: CopyIcon,
  copied: CheckIcon,
  error: XIcon,
};

/**
 * A button that puts `value` on the clipboard. Its icon turns into a tick for two seconds, and a live region says "Copied".
 * When the browser refuses, it shows a cross in the destructive colour and says so instead of failing silently.
 * With children it is an icon and a label; without, a square icon button named "Copy" (pass an `aria-label` to say what is copied).
 */
export function CopyButton({
  value,
  variant = "outline",
  size = "md",
  timeout = 2000,
  onCopied,
  onCopyError,
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  sound = true,
  className,
  children,
  onClick,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: CopyButtonProps) {
  const labelId = useId();
  const [state, setState] = useState<CopyButtonState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    let failure: unknown = null;
    try {
      // Missing on a page that is not served securely: that is a refusal too.
      await navigator.clipboard.writeText(value);
    } catch (error) {
      failure = error ?? new Error("Clipboard unavailable");
    }
    // The clipboard answers later. A button that has left the page starts no timer.
    if (!mounted.current) return;
    setState(failure ? "error" : "copied");
    if (sound) play(failure ? "error" : "success");
    if (failure) onCopyError?.(failure);
    else onCopied?.(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), timeout);
  };

  return (
    <button
      data-slot="copy-button"
      data-surface={BUTTON_SURFACE[variant]}
      data-state={state}
      type="button"
      // The name stays the label while the live region below changes, so "Copied" is heard once, as a status.
      aria-label={ariaLabel ?? (children || ariaLabelledby ? undefined : "Copy")}
      aria-labelledby={ariaLabelledby ?? (children && !ariaLabel ? labelId : undefined)}
      className={cn(
        buttonClass({ variant, size }),
        "max-w-full gap-2",
        !children && SQUARE[size],
        state === "error" && "border-destructive",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void copy();
      }}
      {...props}
    >
      <span aria-hidden="true" className={cn("grid size-4 flex-none", state === "error" && (variant === "outline" || variant === "ghost") && "text-destructive")}>
        {(Object.keys(ICONS) as CopyButtonState[]).map((icon) => {
          const Glyph = ICONS[icon];
          return (
            <Glyph
              key={icon}
              size={16}
              className={cn("col-start-1 row-start-1 transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none", icon !== state && "scale-50 opacity-0")}
            />
          );
        })}
      </span>
      {children && (
        <span id={labelId} className="min-w-0 truncate">
          {children}
        </span>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? copiedLabel : state === "error" ? errorLabel : ""}
      </span>
    </button>
  );
}
