"use client";

import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { MinusIcon } from "@/registry/thrum/icons/minus";

export type InputOTPSize = "sm" | "md" | "lg";

/** What the boxes need to draw themselves: the code so far, the box that takes the next character, and the size. */
type Code = { value: string; active: number; size: InputOTPSize };
const CodeContext = createContext<Code>({ value: "", active: -1, size: "md" });

export type InputOTPProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "type" | "maxLength" | "pattern" | "children"> & {
  /** How many characters the code has. Without children, that many boxes are drawn in one group. */
  maxLength?: number;
  /** The code so far, when the parent holds it. Use with `onValueChange`. */
  value?: string;
  /** The code at first, when the field holds it itself. */
  defaultValue?: string;
  /** Called with the new code after every typed, deleted or pasted character. */
  onValueChange?: (value: string) => void;
  /** Called with the code when the last box is filled. */
  onComplete?: (value: string) => void;
  /** `numeric` takes digits and opens the number pad on a phone. `alphanumeric` takes letters too. */
  type?: "numeric" | "alphanumeric";
  /** Boxes are 28 (`sm`), 32 (`md`) or 40 (`lg`) pixels square. */
  size?: InputOTPSize;
  /** Play the success sound when the last box is filled, if the visitor has sound on. */
  sound?: boolean;
  /** The boxes: `InputOTPGroup`, `InputOTPSlot` and `InputOTPSeparator`. */
  children?: ReactNode;
};

const SLOT: Record<InputOTPSize, string> = {
  sm: "h-7 w-7 text-sm",
  md: "h-8 w-8 text-sm",
  lg: "h-10 w-10 text-base",
};

/**
 * A field for a one-time code, drawn as one box per character. Underneath it is a single text input, so a pasted code,
 * the code suggested from a text message and a password manager all fill it in one go. Name it with a `<label>` or an `aria-label`.
 */
export function InputOTP({
  maxLength = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  type = "numeric",
  size = "md",
  sound = true,
  className,
  children,
  autoComplete = "one-time-code",
  onFocus,
  onBlur,
  ...props
}: InputOTPProps) {
  const [inner, setInner] = useState(defaultValue);
  const [focused, setFocused] = useState(false);

  // Spaces and dashes in a pasted code are dropped, with anything else that does not belong.
  const clean = (text: string) => text.replace(type === "numeric" ? /[^0-9]/g : /[^0-9a-zA-Z]/g, "").slice(0, maxLength);
  const code = clean(value ?? inner);

  const change = (next: string) => {
    if (next === code) return;
    setInner(next);
    onValueChange?.(next);
    if (next.length === maxLength) {
      if (sound) play("success");
      onComplete?.(next);
    } else if (sound && next.length > code.length) {
      play("tick");
    }
  };

  // A deliberate limit: the caret always sits after the last character, so the code is edited from its end only.
  // Editing in the middle would need a selection model for the boxes. Add one when people ask to fix a digit in place.
  const toEnd = (input: HTMLInputElement) => {
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
  };

  return (
    <div data-slot="input-otp" className={cn("group/otp relative inline-flex max-w-full min-w-0 has-disabled:opacity-50", className)}>
      {/* The boxes are a picture of the input's value. Screen readers get the input itself. */}
      <div aria-hidden="true" className="flex min-w-0 items-center gap-2">
        <CodeContext value={{ value: code, active: focused ? Math.min(code.length, maxLength - 1) : -1, size }}>
          {children ?? (
            <InputOTPGroup>
              {Array.from({ length: maxLength }, (_, index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          )}
        </CodeContext>
      </div>
      <input
        {...props}
        data-slot="input-otp-input"
        type="text"
        inputMode={type === "numeric" ? "numeric" : "text"}
        pattern={type === "numeric" ? "[0-9]*" : "[0-9a-zA-Z]*"}
        autoComplete={autoComplete}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={maxLength}
        value={code}
        onChange={(event) => change(clean(event.target.value))}
        onPaste={(event) => {
          // A pasted code replaces what is there, and may be longer than the field before it is cleaned.
          event.preventDefault();
          const pasted = clean(event.clipboardData.getData("text"));
          if (pasted) change(pasted);
        }}
        onSelect={(event) => toEnd(event.currentTarget)}
        onFocus={(event) => {
          setFocused(true);
          toEnd(event.currentTarget);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        // It covers the boxes and is invisible, so a press anywhere focuses it. 16px text keeps a phone from zooming.
        className="absolute inset-0 size-full cursor-text text-base opacity-0 disabled:cursor-not-allowed"
      />
    </div>
  );
}

/** Boxes that sit together, sharing their borders. */
export function InputOTPGroup({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="input-otp-group" className={cn("flex min-w-0 items-center", className)} {...props} />;
}

export type InputOTPSlotProps = ComponentProps<"div"> & {
  /** Which character of the code this box shows, counted from 0. */
  index: number;
};

/** One box. It shows its character, and a caret while it is the box that takes the next one. */
export function InputOTPSlot({ index, className, ...props }: InputOTPSlotProps) {
  const { value, active, size } = useContext(CodeContext);
  const character = value[index];
  const on = active === index;
  return (
    <div
      data-slot="input-otp-slot"
      data-surface="control"
      data-active={on || undefined}
      className={cn(
        // Boxes may shrink below their size, so six of them still fit a 160 pixel container.
        "relative flex min-w-0 shrink items-center justify-center border-y border-e border-input bg-background font-medium text-foreground tabular-nums first:rounded-s-md first:border-s last:rounded-e-md dark:border-foreground/25",
        "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
        "data-active:z-10 data-active:outline-2 data-active:-outline-offset-1 data-active:outline-ring",
        "group-has-aria-invalid/otp:border-destructive",
        SLOT[size],
        className,
      )}
      {...props}
    >
      {character}
      {/* The caret stands still: nothing on the page blinks. */}
      {on && !character && <span data-slot="input-otp-caret" className="h-4 w-px bg-foreground" />}
    </div>
  );
}

/** A dash between two groups, as in 123-456. */
export function InputOTPSeparator({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" className={cn("flex-none text-muted-foreground", className)} {...props}>
      <MinusIcon size={16} />
    </div>
  );
}
