"use client";

import { Fragment, useSyncExternalStore, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** One key of a shortcut: what is printed on it, and its name when the print is a symbol. */
export type ShortcutKey = { label: string; name?: string };

// [name in a shortcut string]: [on Apple devices, elsewhere]. A symbol carries its spoken name.
const KEYS: Record<string, readonly [ShortcutKey, ShortcutKey]> = {
  mod: [{ label: "⌘", name: "Command" }, { label: "Ctrl" }],
  cmd: [{ label: "⌘", name: "Command" }, { label: "Win" }],
  meta: [{ label: "⌘", name: "Command" }, { label: "Win" }],
  ctrl: [{ label: "⌃", name: "Control" }, { label: "Ctrl" }],
  control: [{ label: "⌃", name: "Control" }, { label: "Ctrl" }],
  alt: [{ label: "⌥", name: "Option" }, { label: "Alt" }],
  option: [{ label: "⌥", name: "Option" }, { label: "Alt" }],
  shift: [{ label: "⇧", name: "Shift" }, { label: "Shift" }],
  enter: [{ label: "↵", name: "Return" }, { label: "Enter" }],
  return: [{ label: "↵", name: "Return" }, { label: "Enter" }],
  backspace: [{ label: "⌫", name: "Delete" }, { label: "Backspace" }],
  delete: [{ label: "⌦", name: "Forward delete" }, { label: "Del" }],
  escape: [{ label: "Esc", name: "Escape" }, { label: "Esc", name: "Escape" }],
  esc: [{ label: "Esc", name: "Escape" }, { label: "Esc", name: "Escape" }],
  tab: [{ label: "⇥", name: "Tab" }, { label: "Tab" }],
  space: [{ label: "Space" }, { label: "Space" }],
  up: [{ label: "↑", name: "Up" }, { label: "↑", name: "Up" }],
  down: [{ label: "↓", name: "Down" }, { label: "↓", name: "Down" }],
  left: [{ label: "←", name: "Left" }, { label: "←", name: "Left" }],
  right: [{ label: "→", name: "Right" }, { label: "→", name: "Right" }],
  plus: [{ label: "+", name: "Plus" }, { label: "+", name: "Plus" }],
};

/**
 * Reads a shortcut string into steps of keys. `+` joins keys pressed together and a space separates steps pressed in turn:
 * `"mod+shift+k"` is one step of three keys, `"g i"` is two steps. `mod` is Command on Apple devices and Ctrl elsewhere.
 * A key with no entry is printed as written, with a single letter in upper case. Write the plus key as `plus`, or as `++`.
 */
export function parseKeys(keys: string, apple = false): ShortcutKey[][] {
  return keys
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((step) =>
      (step === "+" ? "plus" : step.replaceAll("++", "+plus"))
        .split("+")
        .filter(Boolean)
        .map((key) => KEYS[key.toLowerCase()]?.[apple ? 0 : 1] ?? { label: key.length === 1 ? key.toUpperCase() : key }),
    );
}

const never = () => () => {};
/** Whether this is an Apple device. False on the server and in the first client render, so the two match. */
function useApple(): boolean {
  return useSyncExternalStore(
    never,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}

/** One key. It is a `<kbd>` element: a 1 pixel frame with a 2 pixel bottom edge, like the side of a key cap. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      data-surface="control"
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-b-2 border-foreground/25 bg-muted px-1 font-mono text-[0.6875rem] leading-none font-medium whitespace-nowrap text-foreground select-none",
        className,
      )}
      {...props}
    />
  );
}

/** Several keys pressed together. An outer `<kbd>`, as HTML writes a combination, with 4 pixels between the keys. */
export function KbdGroup({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd data-slot="kbd-group" className={cn("inline-flex max-w-full flex-wrap items-center gap-1 align-middle font-sans text-xs", className)} {...props} />;
}

export type ShortcutProps = Omit<ComponentProps<"kbd">, "children"> & {
  /** The shortcut as a string: `"mod+k"`, `"shift+enter"`, `"g i"`. See `parseKeys`. */
  keys: string;
};

/**
 * A shortcut written as a string. `mod` and the other modifier names are printed the way the reader's keyboard has them:
 * symbols on Apple devices, words elsewhere. The device is read after the page loads, so the server and the browser agree.
 */
export function Shortcut({ keys, className, ...props }: ShortcutProps) {
  const steps = parseKeys(keys, useApple());
  return (
    <KbdGroup data-slot="shortcut" className={className} {...props}>
      {steps.map((step, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="text-muted-foreground">then</span>}
          {step.map((key, j) => (
            <Kbd key={j}>
              {key.name ? (
                <>
                  <span aria-hidden="true">{key.label}</span>
                  <span className="sr-only">{key.name}</span>
                </>
              ) : (
                key.label
              )}
            </Kbd>
          ))}
        </Fragment>
      ))}
    </KbdGroup>
  );
}
