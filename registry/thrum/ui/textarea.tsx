"use client";

import { useId, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = ComponentProps<"textarea"> & {
  /** Grow with the text, from 64 pixels up to 192, then scroll. A `max-h-` class sets another limit. */
  autoGrow?: boolean;
  /** With `maxLength`: print "used / limit" under the field, and tell screen readers when 20 characters or fewer are left. */
  showCount?: boolean;
};

/** From this many characters left, each change is announced. Above it a screen reader hears nothing while typing. */
const NEAR_LIMIT = 20;

/**
 * A text field of several lines. It is a native `<textarea>`: give it a `<label>` and a `name`.
 * With the counter it sits in a full-width wrapper, so set a width on the parent, not on the field.
 */
export function Textarea({ autoGrow = false, showCount = false, maxLength, value, defaultValue, onChange, className, "aria-describedby": describedBy, ...props }: TextareaProps) {
  const countId = useId();
  // Only the length is kept, and only for a field that holds its own text.
  const [typed, setTyped] = useState(() => String(defaultValue ?? "").length);
  const counted = showCount && maxLength !== undefined && maxLength >= 0;
  const used = value !== undefined ? String(value).length : typed;
  const left = (maxLength ?? 0) - used;

  const field = (
    <textarea
      data-slot="textarea" data-surface="control"
      maxLength={maxLength}
      value={value}
      defaultValue={defaultValue}
      aria-describedby={[describedBy, counted && countId].filter(Boolean).join(" ") || undefined}
      onChange={(event) => {
        setTyped(event.target.value.length);
        onChange?.(event);
      }}
      className={cn(
        // 16px text on phones: anything smaller makes iOS zoom the page when the field takes focus.
        "block min-h-16 w-full min-w-0 rounded-md border border-input bg-background px-2.5 py-1.5 text-base text-foreground placeholder:text-muted-foreground md:text-sm",
        "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        // The browser sizes the field to its text. One that cannot keeps the starting height and scrolls.
        autoGrow ? "field-sizing-content max-h-48 resize-none" : "resize-y",
        className,
      )}
      {...props}
    />
  );
  if (!counted) return field;

  return (
    <div data-slot="textarea-field" className="grid w-full min-w-0 gap-1">
      {field}
      <p id={countId} data-slot="textarea-count" className={cn("justify-self-end text-xs leading-4 tabular-nums", left <= 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
        {used} / {maxLength}
        <span className="sr-only"> characters used</span>
      </p>
      {/* Always in the page, so a screen reader notices when it gets its text. */}
      <span aria-live="polite" className="sr-only">
        {left <= NEAR_LIMIT ? `${Math.max(0, left)} characters left` : ""}
      </span>
    </div>
  );
}
