"use client";

import { createContext, useContext, useRef } from "react";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { ChevronDownIcon } from "@/registry/thrum/icons/chevron-down";

export type AccordionVariant = "lines" | "boxed";

const VariantContext = createContext<AccordionVariant>("lines");

export type AccordionProps = AccordionPrimitive.Root.Props<string> & {
  /** `lines` separates the sections with a rule; `boxed` draws each section as its own bordered box. */
  variant?: AccordionVariant;
  /** With `multiple` off: whether the open section can be closed, leaving none open. */
  collapsible?: boolean;
  /** Play a soft sound when a section opens or closes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * Stacked sections whose bodies open and close: FAQs, settings groups, long forms in steps.
 * One section is open at a time unless `multiple` is set. Each section is an `AccordionItem` with a trigger and content.
 */
export function Accordion({ variant = "lines", collapsible = true, sound = true, multiple = false, value, defaultValue, onValueChange, className, ...props }: AccordionProps) {
  // The last value, so one press makes one sound: opening a section in single mode also closes another.
  const last = useRef<string[]>(defaultValue ?? []);
  return (
    <VariantContext value={variant}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        data-variant={variant}
        data-surface={variant === "lines" ? "panel" : undefined}
        multiple={multiple}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next, details) => {
          if (!multiple && !collapsible && next.length === 0) {
            details.cancel();
            return;
          }
          const before = value ?? last.current;
          last.current = next;
          if (sound) play(next.some((item) => !before.includes(item)) ? "open" : "close");
          onValueChange?.(next, details);
        }}
        className={cn(
          "group/accordion flex w-full flex-col",
          variant === "lines" && "rounded-lg border bg-card px-4 text-card-foreground",
          variant === "boxed" && "gap-2",
          className,
        )}
        {...props}
      />
    </VariantContext>
  );
}

/** One section: an `AccordionTrigger` and its `AccordionContent`. Give it a `value` to open it by name. */
export function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  const variant = useContext(VariantContext);
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      data-surface={variant === "boxed" ? "panel" : undefined}
      className={cn(
        "group-data-[variant=lines]/accordion:border-b group-data-[variant=lines]/accordion:border-foreground/15 group-data-[variant=lines]/accordion:last:border-b-0",
        "group-data-[variant=boxed]/accordion:rounded-lg group-data-[variant=boxed]/accordion:border group-data-[variant=boxed]/accordion:bg-card group-data-[variant=boxed]/accordion:text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}

export type AccordionTriggerProps = AccordionPrimitive.Trigger.Props & {
  /** The level of the heading the trigger sits in. Pick the one that fits the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

/** The section's title: a button inside a heading. The chevron turns when the section opens. */
export function AccordionTrigger({ headingLevel = 3, className, children, ...props }: AccordionTriggerProps) {
  const Heading = `h${headingLevel}` as "h3";
  return (
    <AccordionPrimitive.Header data-slot="accordion-header" render={<Heading />} className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "flex min-h-10 flex-1 cursor-pointer items-center justify-between gap-3 rounded-md py-3 text-start text-sm font-medium",
          "transition-[color] duration-150 ease-out hover:underline hover:underline-offset-4 motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:no-underline",
          "group-data-[variant=boxed]/accordion:px-4",
          "[&[data-panel-open]>svg]:rotate-180",
          className,
        )}
        {...props}
      >
        <span className="min-w-0 break-words">{children}</span>
        <ChevronDownIcon size={16} className="flex-none text-muted-foreground transition-[rotate] duration-200 ease-out motion-reduce:transition-none" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

/** The section's body. Its height opens from 0 and closes back; a second press reverses it halfway. */
export function AccordionContent({ className, children, ...props }: Omit<AccordionPrimitive.Panel.Props, "className"> & { className?: string }) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className={cn(
        "h-(--accordion-panel-height) overflow-hidden text-sm",
        "transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
      )}
      {...props}
    >
      <div className={cn("pb-4 group-data-[variant=boxed]/accordion:px-4", className)}>{children}</div>
    </AccordionPrimitive.Panel>
  );
}
