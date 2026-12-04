"use client";

import { NumberField } from "@base-ui/react/number-field";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { MinusIcon } from "@/registry/thrum/icons/minus";
import { PlusIcon } from "@/registry/thrum/icons/plus";

export type NumberInputSize = "sm" | "md" | "lg";

export type NumberInputProps = Omit<NumberField.Root.Props, "children" | "locale"> & {
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: NumberInputSize;
  /** The locale that formats and reads the number. Fixed by default, so the server and the browser print the same text. */
  locale?: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** The name a screen reader gives the plus button. */
  incrementLabel?: string;
  /** The name a screen reader gives the minus button. */
  decrementLabel?: string;
  /** Play a tick for each step from a button, an arrow key or the wheel, if the visitor has sound on. Typing is silent. */
  sound?: boolean;
};

const SIZE: Record<NumberInputSize, { field: string; step: string }> = {
  sm: { field: "h-7", step: "w-7" },
  md: { field: "h-8", step: "w-8" },
  lg: { field: "h-10", step: "w-10" },
};

const STEP =
  "flex shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none " +
  "hover:bg-accent hover:text-accent-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:bg-transparent data-disabled:hover:text-muted-foreground";

/** The reasons a value changed by a step, as opposed to being typed. */
const STEPPED = new Set(["increment-press", "decrement-press", "keyboard", "wheel", "scrub"]);

/**
 * A field for a number, with a minus and a plus button. It keeps the value inside `min` and `max`, steps by `step`,
 * and prints it with `format`. Hold a button to repeat. Name it with a `<label>` whose `htmlFor` is the `id`, or an `aria-label`.
 */
export function NumberInput({
  size = "md",
  locale = "en-US",
  placeholder,
  incrementLabel = "Increase",
  decrementLabel = "Decrease",
  sound = true,
  className,
  onValueChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: NumberInputProps) {
  return (
    <NumberField.Root
      data-slot="number-input"
      locale={locale}
      onValueChange={(value, details) => {
        if (sound && STEPPED.has(details.reason)) play("tick");
        onValueChange?.(value, details);
      }}
      className={cn("w-full min-w-0", className)}
      {...props}
    >
      <NumberField.Group
        data-slot="number-input-group"
        data-surface="control"
        className={cn(
          "flex w-full overflow-hidden rounded-md border border-input bg-background text-foreground",
          "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
          "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-1 has-[input:focus-visible]:outline-ring",
          "has-[input[aria-invalid=true]]:border-destructive data-disabled:opacity-50",
          SIZE[size].field,
        )}
      >
        <NumberField.Decrement data-slot="number-input-decrement" aria-label={decrementLabel} className={cn(STEP, "border-e border-input", SIZE[size].step)}>
          <MinusIcon size={16} />
        </NumberField.Decrement>
        <NumberField.Input
          data-slot="number-input-field"
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          // 16px text on phones: anything smaller makes iOS zoom the page when the field takes focus.
          className="min-w-0 flex-1 bg-transparent px-2 text-center text-base tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
        />
        <NumberField.Increment data-slot="number-input-increment" aria-label={incrementLabel} className={cn(STEP, "border-s border-input", SIZE[size].step)}>
          <PlusIcon size={16} />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
