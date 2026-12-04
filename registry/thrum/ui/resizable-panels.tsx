"use client";

import { Children, createContext, isValidElement, useContext, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { GripVerticalIcon } from "@/registry/thrum/icons/grip-vertical";
import { initialSizes, isCollapsed, moveHandle, type PanelLimits } from "@/registry/thrum/ui/resizable-panels-layout";

export type ResizableDirection = "horizontal" | "vertical";

export type ResizablePanelGroupProps = ComponentProps<"div"> & {
  /** `horizontal` puts the panels side by side, `vertical` stacks them. */
  direction?: ResizableDirection;
  /** Called with every panel's size in percent after a drag step, a key press or a collapse. Save it to restore the layout later. */
  onLayout?: (sizes: number[]) => void;
  /** Play a tick when a panel collapses or opens again, if the visitor has sound on. */
  sound?: boolean;
};

export type ResizablePanelProps = ComponentProps<"div"> & {
  /** Size in percent at first. Panels without one share what is left equally. */
  defaultSize?: number;
  /** Smallest size in percent while open. */
  minSize?: number;
  /** Largest size in percent. */
  maxSize?: number;
  /** Snap shut when dragged below half of `minSize`, and toggle with Enter on the handle before it. */
  collapsible?: boolean;
  /** Size in percent when collapsed: 0 hides it, a few percent leaves a rail. */
  collapsedSize?: number;
};

export type ResizableHandleProps = Omit<ComponentProps<"div">, "children"> & {
  /** Draw a small grip in the middle of the line, so it reads as something to drag. */
  withHandle?: boolean;
  /** The handle ignores the pointer and the keyboard, and leaves the tab order. */
  disabled?: boolean;
};

type Group = {
  direction: ResizableDirection;
  sizes: number[];
  limits: PanelLimits[];
  ids: string[];
  setDragging: (dragging: boolean) => void;
  update: (next: number[]) => void;
  restore: (index: number) => number;
  element: () => HTMLDivElement | null;
};

const GroupContext = createContext<Group | null>(null);
/** Each child's position: the panel's own index, or for a handle the index of the panel before it. */
const Slot = createContext(0);

const STEP = 2;

const useGroup = () => {
  const group = useContext(GroupContext);
  if (!group) throw new Error("Resizable panels and handles go inside a ResizablePanelGroup.");
  return group;
};

function limitsOf(props: ResizablePanelProps): PanelLimits {
  return { minSize: props.minSize ?? 0, maxSize: props.maxSize ?? 100, collapsible: Boolean(props.collapsible), collapsedSize: props.collapsedSize ?? 0 };
}

/**
 * Panes split by handles that a reader drags, or moves with the keyboard: a sidebar beside an editor, a preview under
 * a query. It follows the WAI-ARIA window splitter pattern. `ResizablePanel` and `ResizableHandle` go directly inside,
 * alternating. Sizes live in the group; it keeps nothing between visits, so save what `onLayout` reports if you need to.
 */
export function ResizablePanelGroup({ direction = "horizontal", onLayout, sound = true, className, children, ...props }: ResizablePanelGroupProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<number[]>([]);
  const [dragging, setDragging] = useState(false);

  // Read the panels' settings from the children, in order. A handle belongs to the panel before it.
  const panels: ResizablePanelProps[] = [];
  const slotted = Children.toArray(children).map((child, i) => {
    const panel = isValidElement<ResizablePanelProps>(child) && child.type === ResizablePanel;
    if (panel) panels.push(child.props);
    return (
      <Slot key={isValidElement(child) && child.key !== null ? child.key : i} value={panel ? panels.length - 1 : Math.max(0, panels.length - 1)}>
        {child}
      </Slot>
    );
  });
  const limits = panels.map(limitsOf);
  const defaults = panels.map((panel) => panel.defaultSize);
  const [state, setState] = useState(() => initialSizes(defaults));
  // A different number of panels starts from their defaults again.
  const sizes = state.length === panels.length ? state : initialSizes(defaults);

  const update = (next: number[]) => {
    if (next.every((size, i) => size === sizes[i])) return;
    let changed = false;
    next.forEach((size, i) => {
      const was = isCollapsed(sizes[i], limits[i]);
      if (was === isCollapsed(size, limits[i])) return;
      changed = true;
      if (!was) restoreTo.current[i] = sizes[i];
    });
    if (changed && sound) play("tick");
    setState(next);
    onLayout?.(next);
  };

  const group: Group = {
    direction,
    sizes,
    limits,
    ids: panels.map((panel, i) => panel.id ?? `${id}-panel-${i}`),
    setDragging,
    update,
    // The size before the last collapse, or the default, but never less than the minimum.
    restore: (index) => Math.max(limits[index].minSize, restoreTo.current[index] ?? defaults[index] ?? limits[index].minSize),
    element: () => ref.current,
  };

  return (
    <GroupContext value={group}>
      <div
        ref={ref}
        data-slot="resizable-panels"
        data-surface="panel"
        data-orientation={direction}
        data-dragging={dragging || undefined}
        className={cn(
          "flex size-full min-h-0 min-w-0 overflow-hidden rounded-lg border bg-card text-card-foreground",
          direction === "vertical" && "flex-col",
          dragging && (direction === "vertical" ? "cursor-row-resize select-none" : "cursor-col-resize select-none"),
          className,
        )}
        {...props}
      >
        {slotted}
      </div>
    </GroupContext>
  );
}

/** What the group reads off its panels. These are settings, not attributes, so they stay off the element. */
const PANEL_SETTINGS = ["defaultSize", "minSize", "maxSize", "collapsible", "collapsedSize", "id"] as const;

/** One pane. Its size is a share of the group; its content scrolls or clips inside it. */
export function ResizablePanel({ className, style, ...rest }: ResizablePanelProps) {
  const props: Record<string, unknown> = { ...rest };
  for (const key of PANEL_SETTINGS) delete props[key];
  const group = useGroup();
  const index = useContext(Slot);
  const size = group.sizes[index] ?? 0;
  const collapsed = isCollapsed(size, group.limits[index]);
  return (
    <div
      id={group.ids[index]}
      data-slot="resizable-panel"
      data-collapsed={collapsed || undefined}
      // A panel shut to nothing leaves the tab order and the accessibility tree.
      inert={size === 0 || undefined}
      className={cn("min-h-0 min-w-0 shrink grow-0 overflow-hidden", className)}
      style={{ flexBasis: `${size}%`, ...style }}
      {...props}
    />
  );
}

/** The line between two panels. Drag it, or focus it and use the arrow keys, Home, End and Enter. */
export function ResizableHandle({ withHandle = false, disabled = false, className, "aria-label": ariaLabel = "Resize", ...props }: ResizableHandleProps) {
  const group = useGroup();
  const index = useContext(Slot);
  const drag = useRef<{ start: number; length: number; sizes: number[]; flip: number } | null>(null);
  const [active, setActive] = useState(false);
  const horizontal = group.direction === "horizontal";
  const before = group.limits[index];
  const after = group.limits[index + 1];
  if (!before || !after) return null;

  const position = (event: PointerEvent) => (horizontal ? event.clientX : event.clientY);
  const rtl = () => {
    const element = group.element();
    return horizontal && element !== null && getComputedStyle(element).direction === "rtl";
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const element = group.element();
    if (disabled || event.button !== 0 || !element) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    const box = element.getBoundingClientRect();
    drag.current = { start: position(event), length: horizontal ? box.width : box.height, sizes: group.sizes, flip: rtl() ? -1 : 1 };
    group.setDragging(true);
    setActive(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.length === 0) return;
    const delta = ((position(event) - start.start) / start.length) * 100 * start.flip;
    group.update(moveHandle(start.sizes, group.limits, index, delta));
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    group.setDragging(false);
    setActive(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const sizes = group.sizes;
    const flip = rtl() ? -1 : 1;
    const keys: Record<string, number> = horizontal ? { ArrowLeft: -STEP * flip, ArrowRight: STEP * flip } : { ArrowUp: -STEP, ArrowDown: STEP };
    let delta: number | null = null;
    if (event.key in keys) {
      delta = keys[event.key];
      // A collapsed panel opens straight to its minimum: a 2 percent step would only snap it shut again.
      if (delta > 0 && isCollapsed(sizes[index], before)) delta = before.minSize - sizes[index];
      if (delta < 0 && isCollapsed(sizes[index + 1], after)) delta = sizes[index + 1] - after.minSize;
    } else if (event.key === "Home") delta = -100;
    else if (event.key === "End") delta = 100;
    else if (event.key === "Enter") {
      // The window splitter pattern: Enter collapses the panel before the handle, and restores it. Failing that, the one after.
      if (before.collapsible) delta = (isCollapsed(sizes[index], before) ? group.restore(index) : before.collapsedSize) - sizes[index];
      else if (after.collapsible) delta = sizes[index + 1] - (isCollapsed(sizes[index + 1], after) ? group.restore(index + 1) : after.collapsedSize);
    }
    if (delta === null) return;
    event.preventDefault();
    group.update(moveHandle(sizes, group.limits, index, delta));
  };

  return (
    <div
      role="separator"
      data-slot="resizable-handle"
      data-disabled={disabled || undefined}
      data-dragging={active || undefined}
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-controls={group.ids[index]}
      // The line runs across the direction the panels are laid out in.
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(group.sizes[index])}
      aria-valuemin={before.collapsible ? before.collapsedSize : before.minSize}
      aria-valuemax={before.maxSize}
      aria-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        "relative flex shrink-0 touch-none items-center justify-center bg-foreground/15 outline-none",
        "transition-[background-color] duration-150 ease-out hover:bg-ring data-dragging:bg-ring motion-reduce:transition-none",
        "focus-visible:bg-ring focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        // The line is 1 pixel; the pointer target around it is 25.
        "after:absolute after:content-['']",
        horizontal ? "w-px cursor-col-resize after:-inset-x-3 after:inset-y-0" : "h-px cursor-row-resize after:-inset-y-3 after:inset-x-0",
        "data-disabled:cursor-default data-disabled:hover:bg-foreground/15",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <span className={cn("z-10 grid place-items-center rounded-sm border border-foreground/20 bg-card text-foreground/75", horizontal ? "h-6 w-3.5" : "h-3.5 w-6")}>
          <GripVerticalIcon size={12} className={horizontal ? undefined : "rotate-90"} />
        </span>
      )}
    </div>
  );
}
