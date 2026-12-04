"use client";

import { createContext, useContext, useId, type ComponentProps } from "react";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";

/** The id of the group's label, so the label part and the group find each other. */
const LabelId = createContext<string | undefined>(undefined);

export type RadioGroupProps = RadioGroupPrimitive.Props<string> & {
  /** `vertical` stacks the options, `horizontal` sets them in a row that wraps. */
  orientation?: "vertical" | "horizontal";
  /** Play a soft click when the selection changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * One choice from a small set, with every option in view. Each `RadioGroupItem` is one option; values are strings.
 * Name the group with `RadioGroupLabel` or an `aria-label`. From about six options up, a select takes less room.
 */
export function RadioGroup({ orientation = "vertical", sound = true, className, onValueChange, ...props }: RadioGroupProps) {
  const labelId = useId();
  return (
    <LabelId value={labelId}>
      <RadioGroupPrimitive
        data-slot="radio-group"
        data-orientation={orientation}
        // An `aria-label` names the group by itself; otherwise the label part does.
        aria-labelledby={props["aria-label"] ? undefined : labelId}
        onValueChange={(value, details) => {
          if (sound) play("select");
          onValueChange?.(value, details);
        }}
        className={cn("flex min-w-0 gap-2 text-sm", orientation === "horizontal" ? "flex-wrap items-start gap-x-4" : "flex-col items-start", className)}
        {...props}
      />
    </LabelId>
  );
}

/** The group's visible name. It is a `<div>`: every option is named by its own label. */
export function RadioGroupLabel({ className, ...props }: ComponentProps<"div">) {
  const id = useContext(LabelId);
  return <div data-slot="radio-group-label" id={id} className={cn("w-full font-medium", className)} {...props} />;
}

export type RadioGroupItemProps = RadioPrimitive.Root.Props<string> & {
  /** `md` is a 16 pixel mark, `lg` is 20. Both are a 24 pixel target. */
  size?: "md" | "lg";
};

/** One option: a radio mark and its text in a `<label>`, so a press on the text picks it too. */
export function RadioGroupItem({ size = "md", className, children, ...props }: RadioGroupItemProps) {
  return (
    <label data-slot="radio-group-item" className={cn("flex min-w-0 cursor-pointer items-start gap-2 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50", className)}>
      <RadioPrimitive.Root
        data-slot="radio"
        data-surface="control"
        className={cn(
          // The pseudo-element keeps both sizes a 24 pixel target. The 16 pixel mark sits level with the first line of 14 pixel text.
          "relative inline-flex shrink-0 items-center justify-center rounded-full border border-input bg-background after:absolute dark:border-foreground/35",
          "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "aria-invalid:border-destructive data-checked:border-primary",
          size === "lg" ? "size-5 after:-inset-0.5" : "mt-0.5 size-4 after:-inset-1",
        )}
        {...props}
      >
        {/* The dot marks the picked option, so selection never rests on the border colour. Kept in the page so it can fade out too. */}
        <RadioPrimitive.Indicator
          keepMounted
          className={cn(
            "rounded-full bg-primary transition-[opacity,scale] duration-150 ease-out data-unchecked:scale-50 data-unchecked:opacity-0 motion-reduce:transition-none",
            size === "lg" ? "size-2.5" : "size-2",
          )}
        />
      </RadioPrimitive.Root>
      <span className="min-w-0">{children}</span>
    </label>
  );
}
