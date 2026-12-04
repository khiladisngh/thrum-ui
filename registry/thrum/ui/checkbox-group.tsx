"use client";

import { createContext, useContext, useId, type ComponentProps } from "react";
import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group";

import { cn } from "@/lib/utils";
import { Checkbox, type CheckboxProps } from "@/registry/thrum/ui/checkbox";

/** The id of the group's label, so the label part and the group find each other. */
const LabelId = createContext<string | undefined>(undefined);

export type CheckboxGroupProps = CheckboxGroupPrimitive.Props & {
  /** `vertical` stacks the options, `horizontal` sets them in a row that wraps. */
  orientation?: "vertical" | "horizontal";
};

/**
 * A set of checkboxes that share one value: the list of ticked names. Each `CheckboxGroupItem` with a `value` is one option.
 * An item with `parent` ticks and clears them all; it needs `allValues`. Name the group with `CheckboxGroupLabel` or an `aria-label`.
 */
export function CheckboxGroup({ orientation = "vertical", className, ...props }: CheckboxGroupProps) {
  const labelId = useId();
  return (
    <LabelId value={labelId}>
      <CheckboxGroupPrimitive
        data-slot="checkbox-group"
        data-orientation={orientation}
        // An `aria-label` names the group by itself; otherwise the label part does.
        aria-labelledby={props["aria-label"] ? undefined : labelId}
        className={cn("flex min-w-0 gap-2 text-sm", orientation === "horizontal" ? "flex-wrap items-start gap-x-4" : "flex-col items-start", className)}
        {...props}
      />
    </LabelId>
  );
}

/** The group's visible name. It is a `<div>`: every box is named by its own label. */
export function CheckboxGroupLabel({ className, ...props }: ComponentProps<"div">) {
  const id = useContext(LabelId);
  return <div data-slot="checkbox-group-label" id={id} className={cn("w-full font-medium", className)} {...props} />;
}

/** One option: a checkbox and its text in a `<label>`, so a press on the text changes the box too. */
export function CheckboxGroupItem({ size = "md", className, children, ...props }: CheckboxProps) {
  return (
    // A disabled option dims as a whole, so the box does not dim a second time.
    <label data-slot="checkbox-group-item" className={cn("flex min-w-0 cursor-pointer items-start gap-2 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50", className)}>
      {/* The 16 pixel box sits 2 pixels down, level with the first line of 14 pixel text. */}
      <Checkbox size={size} className={cn("data-disabled:opacity-100", size === "md" && "mt-0.5")} {...props} />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
