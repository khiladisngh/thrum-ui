"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { AnimatePresence, motion, useIsPresent } from "motion/react";

import { cn } from "@/lib/utils";
import { LoaderCircleIcon } from "@/registry/thrum/icons/loader-circle";
import { XIcon } from "@/registry/thrum/icons/x";
import { DUR, EASE, INSTANT, SPRING, useReducedMotion } from "@/registry/thrum/lib/thrum-motion";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { AnimatedNumber } from "@/registry/thrum/ui/animated-number";
import { BUTTON_SURFACE, buttonClass } from "@/registry/thrum/ui/button";
import { Shortcut } from "@/registry/thrum/ui/kbd";

export type FloatingActionBarPosition = "absolute" | "fixed" | "sticky";
export type FloatingActionBarAlign = "center" | "start" | "end";
export type FloatingActionBarActionVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type FloatingActionBarActionSize = "sm" | "md";

/** Parsed single-step keyboard shortcut chord used for matching global keydown events. */
export type ShortcutChord = {
  key: string;
  mod: boolean;
  meta: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
};

type BarContextValue = {
  open: boolean;
  count: number;
  disabled: boolean;
  sound: boolean;
  clear: () => void;
  notifyAction: () => void;
};

const BarContext = createContext<BarContextValue>({
  open: false,
  count: 0,
  disabled: false,
  sound: true,
  clear: () => {},
  notifyAction: () => {},
});

const GroupDisabledContext = createContext(false);

const POSITION_CLASS: Record<FloatingActionBarPosition, string> = {
  absolute: "absolute inset-x-2 bottom-3 z-20 sm:inset-x-3",
  fixed: "fixed inset-x-3 bottom-4 z-40",
  sticky: "sticky inset-x-2 bottom-3 z-20 sm:inset-x-3",
};

const ALIGN_CLASS: Record<FloatingActionBarAlign, string> = {
  center: "justify-center",
  start: "justify-start",
  end: "justify-end",
};

const SHORTCUT_TONE: Record<FloatingActionBarActionVariant, string> = {
  primary: "[&_kbd]:border-primary-foreground/35 [&_kbd]:bg-primary-foreground/10 [&_kbd]:text-primary-foreground",
  destructive: "[&_kbd]:border-background/35 [&_kbd]:bg-background/10 [&_kbd]:text-background",
  secondary: "",
  outline: "",
  ghost: "",
};

const DEFAULT_COUNT_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
const STATUS_FORMATTER = new Intl.NumberFormat("en-US");

export type FloatingActionBarProps = Omit<ToolbarPrimitive.Root.Props, "orientation" | "className"> & {
  /** Controls bar visibility explicitly. When omitted, the bar opens automatically whenever `count` is greater than 0. */
  open?: boolean;
  /** Number of selected items (clamped to `>= 0`). Drives automatic open state when `open` is omitted. */
  count?: number;
  /** Called when the visitor clicks `FloatingActionBarClear` or presses Escape while `clearOnEscape` is enabled. */
  onClear?: () => void;
  /** Called when the bar requests opening or closing (for example on Escape or clear). */
  onOpenChange?: (open: boolean) => void;
  /** Anchoring mode: `absolute` pins to the nearest relative container, `fixed` to the viewport, `sticky` to a scroll container. */
  position?: FloatingActionBarPosition;
  /** Horizontal alignment along the bottom edge using logical start/end insets. */
  align?: FloatingActionBarAlign;
  /** Pressing Escape while the bar is open invokes `onClear` and `onOpenChange(false)` unless focus is inside an editable field. */
  clearOnEscape?: boolean;
  /** Disables all bulk actions inside the toolbar while keeping controls reachable via arrow keys. */
  disabled?: boolean;
  /** Plays `open`, `close`, and `select` cues through `thrum-sound` when the visitor has sound enabled. */
  sound?: boolean;
  /** Accessible name for the WAI-ARIA toolbar landmark. */
  "aria-label"?: string;
  /** Extra classes merged onto the floating toolbar container. */
  className?: string;
  /** Bar parts: `FloatingActionBarCount`, `FloatingActionBarGroup`, `FloatingActionBarAction`, `FloatingActionBarSeparator`, `FloatingActionBarClear`. */
  children?: ReactNode;
};

type PresenceFrameProps = {
  position: FloatingActionBarPosition;
  align: FloatingActionBarAlign;
  ariaLabel: string;
  disabled: boolean;
  reduced: boolean;
  className?: string;
  toolbarProps: Omit<ToolbarPrimitive.Root.Props, "orientation" | "className" | "disabled" | "aria-label">;
  children?: ReactNode;
};

function FloatingActionBarFrame({
  position,
  align,
  ariaLabel,
  disabled,
  reduced,
  className,
  toolbarProps,
  children,
}: PresenceFrameProps) {
  const isPresent = useIsPresent();

  return (
    <motion.div
      data-slot="floating-action-bar-positioner"
      data-position={position}
      data-align={align}
      initial={reduced ? false : { y: "100%", opacity: 0, scale: 0.98 }}
      animate={{ y: 0, opacity: 1, scale: 1, transition: reduced ? INSTANT : SPRING.surface }}
      exit={
        reduced
          ? { opacity: 0, transition: INSTANT }
          : { y: "100%", opacity: 0, scale: 0.98, transition: { duration: DUR.fast, ease: EASE.out } }
      }
      className={cn("@container pointer-events-none flex", POSITION_CLASS[position], ALIGN_CLASS[align])}
    >
      <ToolbarPrimitive.Root
        data-slot="floating-action-bar"
        data-surface="floating"
        aria-label={ariaLabel}
        disabled={disabled}
        orientation="horizontal"
        className={cn(
          "flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md",
          isPresent ? "pointer-events-auto" : "pointer-events-none",
          className,
        )}
        {...toolbarProps}
      >
        {children}
      </ToolbarPrimitive.Root>
    </motion.div>
  );
}

/**
 * A bottom-anchored contextual toolbar that rises over a list or table when one or more items are selected.
 * It is a floating surface (`data-surface="floating"`), uses WAI-ARIA `role="toolbar"` with roving arrow-key focus,
 * and unmounts cleanly via `AnimatePresence` when selection returns to zero.
 */
export function FloatingActionBar({
  open,
  count = 0,
  onClear,
  onOpenChange,
  position = "absolute",
  align = "center",
  clearOnEscape = true,
  disabled = false,
  sound = true,
  "aria-label": ariaLabel = "Selection actions",
  className,
  children,
  ...toolbarProps
}: FloatingActionBarProps) {
  const clampedCount = clampSelectionCount(count);
  const effectiveOpen = resolveBarOpen(open, clampedCount);
  const reduced = useReducedMotion();

  const prevOpenRef = useRef<boolean | null>(null);
  const suppressCloseRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (suppressTimerRef.current !== null) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
    suppressCloseRef.current = false;
    onClear?.();
    onOpenChange?.(false);
  };

  const notifyAction = () => {
    suppressCloseRef.current = true;
    if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = setTimeout(() => {
      suppressCloseRef.current = false;
      suppressTimerRef.current = null;
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current);
    };
  }, []);

  // Play `open` on user-driven closed -> open transitions and `close` on dismiss (never on initial mount,
  // and never double-firing `close` immediately after a bulk action already played `select`).
  useEffect(() => {
    const previous = prevOpenRef.current;
    prevOpenRef.current = effectiveOpen;
    if (previous === null || previous === effectiveOpen || !sound) return;
    if (effectiveOpen) {
      play("open");
    } else if (!suppressCloseRef.current) {
      play("close");
    }
    suppressCloseRef.current = false;
  }, [effectiveOpen, sound]);

  // Global Escape handler while open; safely ignored inside editable inputs and IME composition.
  useEffect(() => {
    if (!effectiveOpen || !clearOnEscape) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
      onClear?.();
      onOpenChange?.(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [effectiveOpen, clearOnEscape, onClear, onOpenChange]);

  const statusAnnouncement = effectiveOpen && clampedCount > 0 ? `${STATUS_FORMATTER.format(clampedCount)} selected` : "";

  return (
    <BarContext.Provider value={{ open: effectiveOpen, count: clampedCount, disabled, sound, clear, notifyAction }}>
      <span role="status" aria-live="polite" className="sr-only">
        {statusAnnouncement}
      </span>
      <AnimatePresence initial={false}>
        {effectiveOpen && (
          <FloatingActionBarFrame
            position={position}
            align={align}
            ariaLabel={ariaLabel}
            disabled={disabled}
            reduced={reduced}
            className={className}
            toolbarProps={toolbarProps}
          >
            {children}
          </FloatingActionBarFrame>
        )}
      </AnimatePresence>
    </BarContext.Provider>
  );
}

export type FloatingActionBarCountProps = Omit<ComponentProps<"div">, "children"> & {
  /** Overrides the count inherited from `FloatingActionBar` context. */
  count?: number;
  /** Unit label displayed beside the rolling numeral (for example `"selected"`). */
  label?: string;
  /** `Intl.NumberFormatOptions` passed to `AnimatedNumber` for compact or custom formatting. */
  format?: Intl.NumberFormatOptions;
  /** BCP 47 locale tag passed to `AnimatedNumber`. */
  locale?: string;
  /** Extra classes merged onto the count container. */
  className?: string;
};

/** Inline tabular selection readout wrapping `AnimatedNumber` with reserved width so adjacent actions never shift. */
export function FloatingActionBarCount({
  count,
  label = "selected",
  format,
  locale = "en-US",
  className,
  ...props
}: FloatingActionBarCountProps) {
  const ctx = useContext(BarContext);
  const resolvedCount = clampSelectionCount(count ?? ctx.count);

  return (
    <div
      data-slot="floating-action-bar-count"
      className={cn(
        "inline-flex min-h-7 max-w-full min-w-0 shrink-0 items-center gap-1.5 px-2 text-xs font-medium whitespace-nowrap text-foreground tabular-nums lining-nums select-none",
        className,
      )}
      {...props}
    >
      <AnimatedNumber
        value={resolvedCount}
        format={format ?? DEFAULT_COUNT_FORMAT}
        locale={locale}
        sound={false}
        className="font-semibold text-foreground tabular-nums lining-nums"
      />
      {label ? <span className="min-w-0 truncate font-normal text-muted-foreground">{label}</span> : null}
    </div>
  );
}

export type FloatingActionBarGroupProps = Omit<ToolbarPrimitive.Group.Props, "className"> & {
  /** Disables every action inside the group. */
  disabled?: boolean;
  /** Optional accessible name describing the group of related bulk actions. */
  "aria-label"?: string;
  /** Extra classes merged onto the action group. */
  className?: string;
  children?: ReactNode;
};

/** Groups related bulk actions inside the floating bar and can disable them together. */
export function FloatingActionBarGroup({ disabled = false, className, children, ...props }: FloatingActionBarGroupProps) {
  const parentDisabled = useContext(GroupDisabledContext);
  const effectiveDisabled = disabled || parentDisabled;
  return (
    <GroupDisabledContext.Provider value={effectiveDisabled}>
      <ToolbarPrimitive.Group
        data-slot="floating-action-bar-group"
        disabled={effectiveDisabled}
        className={cn("flex max-w-full min-w-0 flex-wrap items-center gap-1", className)}
        {...props}
      >
        {children}
      </ToolbarPrimitive.Group>
    </GroupDisabledContext.Provider>
  );
}

/** Wraps plain text nodes in a truncating span so icon + label actions ellipsis cleanly without overflowing narrow containers. */
function renderTruncatableChildren(children: ReactNode): ReactNode {
  if (typeof children === "string" || typeof children === "number") {
    return <span className="min-w-0 truncate">{children}</span>;
  }
  if (Array.isArray(children)) {
    return children.map((child, index) =>
      typeof child === "string" || typeof child === "number" ? (
        <span key={index} className="min-w-0 truncate">
          {child}
        </span>
      ) : (
        child
      ),
    );
  }
  return children;
}

export type FloatingActionBarActionProps = Omit<ToolbarPrimitive.Button.Props, "className" | "onClick"> & {
  /** Button weight: `ghost` for secondary actions, `secondary`/`outline` for control-framed actions, `primary` for the single main action, `destructive` for irreversible actions. */
  variant?: FloatingActionBarActionVariant;
  /** Control height: `sm` is 28 px tall, `md` is 32 px tall. */
  size?: FloatingActionBarActionSize;
  /** Optional shortcut chord string (for example `"mod+e"`, `"mod+backspace"`) displayed via `Shortcut` and optionally bound while open. */
  shortcut?: string;
  /** When true and `shortcut` is set, pressing the chord while the bar is open activates the action. */
  bindShortcut?: boolean;
  /** Shows an inline busy state (`aria-busy`, `aria-disabled`) while keeping the button's width and keyboard focus. */
  loading?: boolean;
  /** Dimmed and non-interactive while staying arrow-key reachable for screen reader discovery. */
  disabled?: boolean;
  /** Runs when the action is clicked or activated via keyboard/shortcut; plays the `select` cue once when sound is enabled. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** Extra classes merged onto the action button. */
  className?: string;
  children?: ReactNode;
};

/** A bulk action button inside `FloatingActionBar`, with variant surface mapping, optional OS-aware shortcut binding, and stable loading state. */
export function FloatingActionBarAction({
  variant = "ghost",
  size = "md",
  shortcut,
  bindShortcut = true,
  loading = false,
  disabled = false,
  focusableWhenDisabled = true,
  onClick,
  className,
  children,
  ref,
  ...props
}: FloatingActionBarActionProps) {
  const { open, disabled: barDisabled, sound, notifyAction } = useContext(BarContext);
  const groupDisabled = useContext(GroupDisabledContext);
  const effectiveDisabled = disabled || barDisabled || groupDisabled;
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const setButtonRef = (node: HTMLButtonElement | null) => {
    buttonRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref && typeof ref === "object") ref.current = node;
  };

  useEffect(() => {
    if (!open || !shortcut || !bindShortcut || effectiveDisabled || loading) return;
    const chord = parseShortcutChord(shortcut);
    if (!chord) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const apple = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
      if (!matchesShortcutEvent(event, chord, apple)) return;
      event.preventDefault();
      buttonRef.current?.click();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, shortcut, bindShortcut, effectiveDisabled, loading]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading || effectiveDisabled) {
      event.preventDefault();
      return;
    }
    notifyAction();
    if (sound) play("select");
    onClick?.(event);
  };

  const ariaKeyShortcuts = props["aria-keyshortcuts"] ?? formatAriaKeyShortcuts(shortcut);

  return (
    <ToolbarPrimitive.Button
      ref={setButtonRef}
      data-slot="floating-action-bar-action"
      data-surface={BUTTON_SURFACE[variant]}
      disabled={effectiveDisabled}
      focusableWhenDisabled={focusableWhenDisabled}
      aria-disabled={loading || effectiveDisabled || undefined}
      aria-busy={loading || undefined}
      aria-keyshortcuts={ariaKeyShortcuts}
      onClick={handleClick}
      className={cn(
        buttonClass({ variant, size }),
        "max-w-full min-w-0 gap-1.5 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:active:scale-100 [&_svg]:size-3.5 [&_svg]:shrink-0",
        size === "sm" ? "px-2" : "px-2.5",
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <LoaderCircleIcon size={14} className="animate-spin motion-reduce:animate-none" />
        </span>
      )}
      <span className={cn("inline-flex max-w-full min-w-0 items-center gap-1.5 [&>span]:min-w-0 [&>span]:truncate", loading && "opacity-0")}>
        {renderTruncatableChildren(children)}
        {shortcut && (
          <Shortcut
            data-slot="floating-action-bar-shortcut"
            keys={shortcut}
            aria-hidden="true"
            className={cn("ms-0.5 hidden shrink-0 gap-0.5 @[420px]:inline-flex", SHORTCUT_TONE[variant])}
          />
        )}
      </span>
    </ToolbarPrimitive.Button>
  );
}

export type FloatingActionBarSeparatorProps = Omit<ToolbarPrimitive.Separator.Props, "className"> & {
  /** Extra classes merged onto the separator. */
  className?: string;
};

/** Hairline 1 px vertical divider between the count, action groups, and clear control. */
export function FloatingActionBarSeparator({ className, ...props }: FloatingActionBarSeparatorProps) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="floating-action-bar-separator"
      className={cn("mx-0.5 hidden h-5 w-px shrink-0 bg-border @[380px]:block", className)}
      {...props}
    />
  );
}

export type FloatingActionBarClearProps = Omit<ToolbarPrimitive.Button.Props, "className"> & {
  /** Accessible name for the clear-selection dismiss button. */
  label?: string;
  /** Shortcut hint rendered when `showShortcut` is true. */
  shortcut?: string;
  /** Displays the Esc keycap beside the clear icon. */
  showShortcut?: boolean;
  /** Extra classes merged onto the clear button. */
  className?: string;
  /** Optional icon or label overriding the default `XIcon`. */
  children?: ReactNode;
};

/** Ghost clear-selection dismiss button that resets selection and invokes `onClear` / `onOpenChange(false)`. */
export function FloatingActionBarClear({
  label = "Clear selection",
  shortcut = "esc",
  showShortcut = false,
  className,
  children,
  onClick,
  ...props
}: FloatingActionBarClearProps) {
  const { clear } = useContext(BarContext);
  const ariaKeyShortcuts = props["aria-keyshortcuts"] ?? formatAriaKeyShortcuts(shortcut);

  return (
    <ToolbarPrimitive.Button
      data-slot="floating-action-bar-clear"
      aria-label={props["aria-label"] ?? label}
      aria-keyshortcuts={ariaKeyShortcuts}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) clear();
      }}
      className={cn(
        buttonClass({ variant: "ghost", size: showShortcut ? "md" : "icon" }),
        "shrink-0 gap-1.5 text-muted-foreground hover:text-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:active:scale-100 [&_svg]:size-4 [&_svg]:shrink-0",
        showShortcut && "px-2",
        className,
      )}
      {...props}
    >
      {children ?? <XIcon size={16} />}
      {showShortcut && shortcut && (
        <Shortcut
          data-slot="floating-action-bar-shortcut"
          keys={shortcut}
          aria-hidden="true"
          className="hidden shrink-0 gap-0.5 @[420px]:inline-flex"
        />
      )}
    </ToolbarPrimitive.Button>
  );
}

const KEY_ALIASES: Record<string, string> = {
  esc: "escape",
  escape: "escape",
  enter: "enter",
  return: "enter",
  backspace: "backspace",
  del: "delete",
  delete: "delete",
  space: " ",
  tab: "tab",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  plus: "+",
};

const ARIA_KEY_NAMES: Record<string, string> = {
  escape: "Escape",
  enter: "Enter",
  backspace: "Backspace",
  delete: "Delete",
  " ": "Space",
  tab: "Tab",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
  "+": "Plus",
};

/** Clamps a selection count to a finite non-negative number. */
export function clampSelectionCount(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return count;
}

/** Resolves whether the bar is open: explicit `open` wins, otherwise opens whenever `count > 0`. */
export function resolveBarOpen(open: boolean | undefined, count: number): boolean {
  return open !== undefined ? open : clampSelectionCount(count) > 0;
}

/**
 * Returns true when a keyboard event originates from an editable control (`input`, `textarea`, `select`,
 * or `contentEditable`), so global bar shortcuts and Escape never hijack typing.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as {
    tagName?: unknown;
    isContentEditable?: unknown;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  };
  if (typeof el.tagName === "string") {
    const tag = el.tagName.toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  }
  if (el.isContentEditable === true) return true;
  if (typeof el.getAttribute === "function") {
    const attr = el.getAttribute("contenteditable");
    if (attr === "" || attr === "true" || attr === "plaintext-only") return true;
  }
  if (typeof el.closest === "function") {
    return Boolean(el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'));
  }
  return false;
}

/**
 * Parses a single-step shortcut string (for example `"mod+e"`, `"mod+shift+a"`, `"mod+delete"`, `"esc"`)
 * into a structured chord. Multi-step sequences with spaces return `null`.
 */
export function parseShortcutChord(shortcut: string): ShortcutChord | null {
  const trimmed = shortcut.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const normalized = trimmed === "+" ? "plus" : trimmed.replaceAll("++", "+plus");
  const tokens = normalized
    .split("+")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const chord: ShortcutChord = { key: "", mod: false, meta: false, ctrl: false, alt: false, shift: false };
  for (const token of tokens) {
    if (token === "mod") chord.mod = true;
    else if (token === "cmd" || token === "meta") chord.meta = true;
    else if (token === "ctrl" || token === "control") chord.ctrl = true;
    else if (token === "alt" || token === "option") chord.alt = true;
    else if (token === "shift") chord.shift = true;
    else {
      if (chord.key) return null;
      chord.key = KEY_ALIASES[token] ?? token;
    }
  }
  return chord.key ? chord : null;
}

/** Matches a keyboard event against a parsed `ShortcutChord` for either Apple (`mod` = Meta) or non-Apple (`mod` = Ctrl). */
export function matchesShortcutEvent(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "defaultPrevented" | "isComposing">,
  chord: ShortcutChord,
  apple: boolean,
): boolean {
  if (event.defaultPrevented || event.isComposing) return false;
  const needMeta = chord.meta || (chord.mod && apple);
  const needCtrl = chord.ctrl || (chord.mod && !apple);
  if (Boolean(event.metaKey) !== needMeta) return false;
  if (Boolean(event.ctrlKey) !== needCtrl) return false;
  if (Boolean(event.altKey) !== chord.alt) return false;
  if (Boolean(event.shiftKey) !== chord.shift) return false;
  const eventKey = event.key === " " ? " " : event.key.toLowerCase();
  return eventKey === chord.key;
}

/** Formats a parsed chord into a deterministic WAI-ARIA `aria-keyshortcuts` string. */
export function formatAriaKeyShortcuts(shortcut: string | undefined): string | undefined {
  if (!shortcut) return undefined;
  const chord = parseShortcutChord(shortcut);
  if (!chord) return undefined;
  const parts: string[] = [];
  if (chord.ctrl || chord.mod) parts.push("Control");
  if (chord.meta) parts.push("Meta");
  if (chord.alt) parts.push("Alt");
  if (chord.shift) parts.push("Shift");
  const keyName = ARIA_KEY_NAMES[chord.key] ?? (chord.key.length === 1 ? chord.key.toUpperCase() : chord.key);
  parts.push(keyName);
  return parts.join("+");
}
