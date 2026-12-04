"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";

import { cn } from "@/lib/utils";
import { CheckIcon } from "@/registry/thrum/icons/check";
import { ChevronDownIcon } from "@/registry/thrum/icons/chevron-down";
import { LoaderCircleIcon } from "@/registry/thrum/icons/loader-circle";
import { PlusIcon } from "@/registry/thrum/icons/plus";
import { XIcon } from "@/registry/thrum/icons/x";
import { play } from "@/registry/thrum/lib/thrum-sound";

/** The shape of an option. Base UI reads `label` for the field's text and `value` for a form. */
export type ComboboxOption = { value: string; label: string; disabled?: boolean };
/** A group of options under a heading, for `items`. */
export type ComboboxOptionGroup<Option = ComboboxOption> = { label: string; items: readonly Option[] };

/** The option `allowCreate` adds to the list. Picking it creates `create`. */
type CreateOption = ComboboxOption & { create: string };
const isCreate = (item: unknown): item is CreateOption => typeof item === "object" && item !== null && typeof (item as CreateOption).create === "string";

type Shared = { loading: boolean; loadingLabel: string };
const SharedContext = createContext<Shared>({ loading: false, loadingLabel: "Loading…" });

export type ComboboxProps<Value> = ComboboxPrimitive.Root.Props<Value> & {
  /** Results are being fetched: the list shows a loading row instead of its empty row, and is marked busy. */
  loading?: boolean;
  /** The text of the loading row. */
  loadingLabel?: string;
  /** Offer `Create "text"` when the typed text matches no option exactly. Needs flat `items` of `{ value, label }`. */
  allowCreate?: boolean;
  /** Called with the typed text when the create option is picked. The new option is selected and kept in the list. */
  onCreate?: (text: string) => void;
  /** Play a soft sound when the list opens or closes and a click when an option is picked, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A text field that filters a list of options and holds one of them. Use it for long lists, lists loaded as the reader types,
 * and lists the reader may add to. For a short fixed list, a select is simpler. Name the input with a `<label>` or an `aria-label`.
 */
export function Combobox<Value>({
  loading = false,
  loadingLabel = "Loading…",
  allowCreate = false,
  onCreate,
  sound = true,
  items,
  value,
  defaultValue,
  onValueChange,
  onOpenChange,
  inputValue,
  onInputValueChange,
  ...props
}: ComboboxProps<Value>) {
  const [own, setOwn] = useState<Value | null>(defaultValue ?? null);
  const [typed, setTyped] = useState("");
  // Options made with "Create" stay in the list, so the field can show the one it holds.
  const [created, setCreated] = useState<ComboboxOption[]>([]);
  const selected = value !== undefined ? value : own;
  const query = String(inputValue ?? typed).trim();

  let shown = items;
  if (allowCreate && Array.isArray(items) && !items.some((item) => item && typeof item === "object" && "items" in item)) {
    const flat = [...(items as unknown as ComboboxOption[]), ...created.filter((option) => !(items as unknown as ComboboxOption[]).some((item) => item.value === option.value))];
    const lower = query.toLocaleLowerCase();
    const exact = flat.some((item) => String(item.label ?? item).toLocaleLowerCase() === lower);
    const offer: CreateOption[] = query && !exact ? [{ value: `\u0000create:${query}`, label: `Create "${query}"`, create: query }] : [];
    shown = [...flat, ...offer] as unknown as typeof items;
  }

  return (
    <SharedContext.Provider value={{ loading, loadingLabel }}>
      <ComboboxPrimitive.Root<Value>
        items={shown}
        value={selected}
        inputValue={inputValue}
        onInputValueChange={(next, details) => {
          setTyped(next);
          onInputValueChange?.(next, details);
        }}
        onOpenChange={(open, details) => {
          // Picking an option also closes the list. That press gets the pick's click, not a second sound.
          if (sound && details.reason !== "item-press") play(open ? "open" : "close");
          onOpenChange?.(open, details);
        }}
        onValueChange={(next, details) => {
          let picked = next;
          if (isCreate(next)) {
            const option: ComboboxOption = { value: next.create, label: next.create };
            setCreated((list) => [...list, option]);
            onCreate?.(next.create);
            picked = option as Value;
          }
          if (sound && picked !== null) play("select");
          setOwn(picked);
          onValueChange?.(picked, details);
        }}
        {...props}
      />
    </SharedContext.Provider>
  );
}

export type ComboboxInputProps = Omit<ComboboxPrimitive.Input.Props, "size"> & {
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: "sm" | "md" | "lg";
  /** Show a button that clears the value while there is one. */
  showClear?: boolean;
  /** The name of the clear button. */
  clearLabel?: string;
  /** Show the chevron button that opens the list. */
  showTrigger?: boolean;
};

const HEIGHT = { sm: "h-7", md: "h-8", lg: "h-10" } as const;
const SMALL_BUTTON =
  "grid size-6 flex-none cursor-pointer place-items-center rounded-sm text-muted-foreground transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring data-disabled:pointer-events-none [&_svg]:size-4";

/** The field: the text input, a clear button while there is a value, and a chevron that opens the list. */
export function ComboboxInput({ size = "md", showClear = true, clearLabel = "Clear", showTrigger = true, className, ...props }: ComboboxInputProps) {
  return (
    <ComboboxPrimitive.InputGroup
      data-slot="combobox"
      data-surface="control"
      className={cn(
        "flex w-full min-w-0 items-center gap-1 rounded-md border border-input bg-background ps-2.5 pe-1 text-foreground",
        "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-1 has-[input:focus-visible]:outline-ring has-[input[aria-invalid=true]]:border-destructive",
        "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50",
        HEIGHT[size],
        className,
      )}
    >
      <ComboboxPrimitive.Input
        data-slot="combobox-input"
        // 16px text on phones: anything smaller makes iOS zoom the page when the field takes focus.
        className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
        {...props}
      />
      {showClear && (
        <ComboboxPrimitive.Clear data-slot="combobox-clear" aria-label={clearLabel} className={SMALL_BUTTON}>
          <XIcon />
        </ComboboxPrimitive.Clear>
      )}
      {showTrigger && (
        <ComboboxPrimitive.Trigger data-slot="combobox-trigger" aria-label="Show options" className={cn(SMALL_BUTTON, "[&_svg]:transition-[rotate] [&_svg]:duration-150 data-popup-open:[&_svg]:rotate-180 motion-reduce:[&_svg]:transition-none")}>
          <ChevronDownIcon />
        </ComboboxPrimitive.Trigger>
      )}
    </ComboboxPrimitive.InputGroup>
  );
}

/**
 * The list's panel. It opens under the field, as wide as the field, and scrolls when it is taller than the space it has.
 * It is a floating surface, so it turns to glass when the page's material asks for it. While loading it shows a loading row.
 */
export function ComboboxContent({ className, children, ...props }: ComboboxPrimitive.Popup.Props) {
  const { loading, loadingLabel } = useContext(SharedContext);
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner sideOffset={4} collisionPadding={8} className="z-50 outline-none">
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          data-surface="floating"
          aria-busy={loading || undefined}
          className={cn(
            "max-h-[min(var(--available-height),22rem)] w-(--anchor-width) max-w-(--available-width) min-w-40 origin-(--transform-origin) scroll-py-2 overflow-y-auto overscroll-contain rounded-lg border bg-popover p-2 text-popover-foreground shadow-md outline-none",
            "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {/* Always in the page, so its changes are announced. */}
          <ComboboxPrimitive.Status data-slot="combobox-status" className="text-sm text-muted-foreground">
            {loading && (
              <span className="flex min-h-8 items-center gap-2 px-2">
                <LoaderCircleIcon className="size-4 flex-none animate-spin motion-reduce:animate-none" />
                {loadingLabel}
              </span>
            )}
          </ComboboxPrimitive.Status>
          {children}
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

/** The options. Pass a function that draws one item: `{(item) => <ComboboxItem value={item}>{item.label}</ComboboxItem>}`. */
export function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
  return <ComboboxPrimitive.List data-slot="combobox-list" className={cn("outline-none", className)} {...props} />;
}

/** One option. A tick marks the selected one; the create option shows a plus. */
export function ComboboxItem({ className, children, value, ...props }: ComboboxPrimitive.Item.Props) {
  const create = isCreate(value);
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      data-create={create ? "" : undefined}
      value={value}
      className={cn(
        "grid min-h-8 cursor-default grid-cols-[1fr_1rem] items-center gap-2 rounded-sm py-1.5 ps-2 pe-2 text-sm outline-none select-none",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50",
        create && "grid-cols-[1rem_1fr]",
        className,
      )}
      {...props}
    >
      {create ? (
        <>
          <PlusIcon className="size-4 text-muted-foreground" />
          <span className="min-w-0 break-words">{children}</span>
        </>
      ) : (
        <>
          <span className="min-w-0 break-words">{children}</span>
          {/* The tick marks the selected option, so selection never rests on the highlight colour. */}
          <ComboboxPrimitive.ItemIndicator className="[&_svg]:size-4">
            <CheckIcon />
          </ComboboxPrimitive.ItemIndicator>
        </>
      )}
    </ComboboxPrimitive.Item>
  );
}

/** Options that belong together, under a `ComboboxLabel`. Pass the group's `items` and draw them with `ComboboxCollection`. */
export function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return <ComboboxPrimitive.Group data-slot="combobox-group" className={cn("not-last:mb-1", className)} {...props} />;
}

export function ComboboxLabel({ className, ...props }: ComboboxPrimitive.GroupLabel.Props) {
  return <ComboboxPrimitive.GroupLabel data-slot="combobox-label" className={cn("px-2 py-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />;
}

/** Draws the filtered items of the group it sits in. */
export function ComboboxCollection(props: ComboboxPrimitive.Collection.Props) {
  return <ComboboxPrimitive.Collection {...props} />;
}

export function ComboboxSeparator({ className, ...props }: ComboboxPrimitive.Separator.Props) {
  return <ComboboxPrimitive.Separator data-slot="combobox-separator" className={cn("-mx-2 my-1 h-px bg-border", className)} {...props} />;
}

/** The row shown when nothing matches. Hidden while the list is loading. */
export function ComboboxEmpty({ className, children = "No results", ...props }: Omit<ComboboxPrimitive.Empty.Props, "children"> & { children?: ReactNode }) {
  const { loading } = useContext(SharedContext);
  return (
    <ComboboxPrimitive.Empty data-slot="combobox-empty" className={cn("text-sm text-muted-foreground", className)} {...props}>
      {loading ? null : <span className="flex min-h-8 items-center px-2">{children}</span>}
    </ComboboxPrimitive.Empty>
  );
}
