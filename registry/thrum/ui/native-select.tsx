"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { ChevronDownIcon } from "@/registry/thrum/icons/chevron-down";
import { play } from "@/registry/thrum/lib/thrum-sound";

export type NativeSelectSize = "sm" | "md" | "lg";

export type NativeSelectProps = Omit<ComponentProps<"select">, "size"> & {
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. It replaces the native `size` attribute, which turns a select into a list box. */
  size?: NativeSelectSize;
  /** Play a soft click when an option is chosen, if the visitor has sound on. */
  sound?: boolean;
};

const SIZE: Record<NativeSelectSize, string> = {
  sm: "h-7 ps-2 pe-7",
  md: "h-8 ps-2.5 pe-8",
  lg: "h-10 ps-3 pe-9",
};

/**
 * A native `<select>` with the theme's border, focus ring and chevron. The list is the platform's own picker, which is
 * the better one on a phone and in dense forms. Give it a `<label>`. For groups with a styled list, use the select.
 */
export function NativeSelect({ size = "md", sound = true, className, onChange, children, ...props }: NativeSelectProps) {
  return (
    <div data-slot="native-select-wrapper" className={cn("relative w-full min-w-0 has-[>select:disabled]:opacity-50", className)}>
      <select
        data-slot="native-select"
        data-surface="control"
        className={cn(
          // 16px text on phones: anything smaller makes iOS zoom the page when the field takes focus.
          "w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-input bg-background text-base text-foreground md:text-sm",
          "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
          "disabled:cursor-not-allowed aria-invalid:border-destructive",
          // While the empty option is the selected one, its text reads as a placeholder.
          "has-[option[value='']:checked]:text-muted-foreground",
          SIZE[size],
        )}
        onChange={(event) => {
          if (sound) play("select");
          onChange?.(event);
        }}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        size={16}
        className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground", size === "lg" ? "end-3" : size === "sm" ? "end-2" : "end-2.5")}
      />
    </div>
  );
}

/** One option. The platform draws the open list, so only its colours follow the theme. */
export function NativeSelectOption({ className, ...props }: ComponentProps<"option">) {
  return <option data-slot="native-select-option" className={cn("bg-background text-foreground", className)} {...props} />;
}

/** Options that belong together, under the group's `label`. */
export function NativeSelectOptGroup({ className, ...props }: ComponentProps<"optgroup">) {
  return <optgroup data-slot="native-select-optgroup" className={cn("bg-background text-foreground", className)} {...props} />;
}
