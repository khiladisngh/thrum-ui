"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { CheckIcon } from "@/registry/thrum/icons/check";
import { ChevronDownIcon } from "@/registry/thrum/icons/chevron-down";

export type SelectProps = SelectPrimitive.Root.Props<string> & {
  /** Play a soft sound when the list opens or closes and a click when a new option is picked, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A field that opens a list and holds one of its options. Use it for five or more choices; for fewer, radio buttons or
 * a segmented control show them all at once. Values are strings. Name it with a `<label>` or an `aria-label` on the trigger.
 */
export function Select({ sound = true, onOpenChange, onValueChange, ...props }: SelectProps) {
  return (
    <SelectPrimitive.Root
      onOpenChange={(open, details) => {
        // Picking an option also closes the list. That press gets the pick's click, not a second sound.
        if (sound && details.reason !== "item-press") play(open ? "open" : "close");
        onOpenChange?.(open, details);
      }}
      onValueChange={(value, details) => {
        if (sound) play("select");
        onValueChange?.(value, details);
      }}
      {...props}
    />
  );
}

export type SelectTriggerProps = SelectPrimitive.Trigger.Props & {
  /** Shown while nothing is selected. */
  placeholder?: string;
};

/** The field. It shows the selected option's text, or the placeholder. */
export function SelectTrigger({ placeholder, className, children, ...props }: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select"
      data-surface="control"
      className={cn(
        "flex h-8 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-background px-2.5 text-left text-base text-foreground select-none md:text-sm",
        "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    >
      {children ?? <SelectPrimitive.Value placeholder={placeholder} className="min-w-0 truncate data-placeholder:text-muted-foreground" />}
      <SelectPrimitive.Icon className="flex-none text-muted-foreground">
        <ChevronDownIcon size={16} />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/**
 * The list. It opens under the field, as wide as the field, and scrolls when it is taller than the space it has.
 * It is a floating surface, so it turns to glass when the page's material asks for it.
 */
export function SelectContent({ className, children, ...props }: SelectPrimitive.Popup.Props) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner sideOffset={4} alignItemWithTrigger={false} className="z-50 outline-none">
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-surface="floating"
          className={cn(
            "max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none",
            "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {children}
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

/** One option. Its text is what the field shows once it is picked. */
export function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "grid min-h-8 cursor-default grid-cols-[1fr_1rem] items-center gap-2 rounded-sm py-1.5 pr-2 pl-2.5 text-sm outline-none select-none",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      {/* The tick marks the selected option, so selection never rests on the highlight colour. */}
      <SelectPrimitive.ItemIndicator>
        <CheckIcon size={16} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

/** Options that belong together, under a `SelectLabel`. */
export function SelectGroup(props: SelectPrimitive.Group.Props) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

export function SelectLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
  return <SelectPrimitive.GroupLabel data-slot="select-label" className={cn("px-2.5 py-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />;
}

export function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}
