"use client";

import { createContext, useContext, useId, useState, type ComponentProps } from "react";
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";

import { cn } from "@/lib/utils";

type Description = { id: string; mount: () => () => void };
const DescriptionContext = createContext<Description | null>(null);

/**
 * A group of fields that belong together: an address, a set of options. It is a native `<fieldset>`, named by its legend.
 * `disabled` switches off every control inside it at once.
 */
export function Fieldset({ className, "aria-describedby": describedBy, ...props }: FieldsetPrimitive.Root.Props) {
  const id = useId();
  // The group is described by its description only while one is in the page: an id that points at nothing is an error.
  const [described, setDescribed] = useState(false);
  const [mount] = useState(() => () => {
    setDescribed(true);
    return () => setDescribed(false);
  });
  return (
    <DescriptionContext value={{ id, mount }}>
      <FieldsetPrimitive.Root
        data-slot="fieldset"
        aria-describedby={[describedBy, described && id].filter(Boolean).join(" ") || undefined}
        // A native fieldset is as wide as its widest child unless it is told otherwise.
        className={cn("flex w-full min-w-0 flex-col gap-4 border-0 p-0", className)}
        {...props}
      />
    </DescriptionContext>
  );
}

/** The group's name. A `<div>` linked to the fieldset, so it can be laid out like any block, which a native `<legend>` cannot. */
export function FieldsetLegend({ className, ...props }: FieldsetPrimitive.Legend.Props) {
  return <FieldsetPrimitive.Legend data-slot="fieldset-legend" className={cn("text-base leading-5 font-semibold text-foreground [overflow-wrap:anywhere]", className)} {...props} />;
}

/** One or two sentences under the legend. Screen readers read them after the group's name. */
export function FieldsetDescription({ className, ...props }: Omit<ComponentProps<"p">, "id" | "ref">) {
  const description = useContext(DescriptionContext);
  return (
    <p
      id={description?.id}
      ref={description?.mount}
      data-slot="fieldset-description"
      // Pulled up to the legend: the two read as one heading, 4 pixels apart.
      className={cn("-mt-3 text-sm text-muted-foreground [overflow-wrap:anywhere]", className)}
      {...props}
    />
  );
}
