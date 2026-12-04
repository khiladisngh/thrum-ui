"use client";

import type { ComponentProps } from "react";
import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";

import { cn } from "@/lib/utils";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  MENU_CONTENT,
  MenuSoundContext,
  playMenuOpen,
} from "@/registry/thrum/ui/dropdown-menu";

export type ContextMenuProps = ContextMenuPrimitive.Root.Props & {
  /** Play a soft sound when the menu opens or closes, a click when an item is picked and a pair of clicks when a checkbox item changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * The menu of an area: it opens where the pointer is on a right-click, and on a long press on a touch screen.
 * `ContextMenuTrigger` is the area, `ContextMenuContent` the list. Its rows are the dropdown menu's rows under their own names.
 */
export function ContextMenu({ sound = true, onOpenChange, ...props }: ContextMenuProps) {
  return (
    <MenuSoundContext.Provider value={sound}>
      <ContextMenuPrimitive.Root
        onOpenChange={(open, details) => {
          if (sound) playMenuOpen(open, details.reason);
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </MenuSoundContext.Provider>
  );
}

/**
 * The area the menu belongs to. A right-click or a 500 ms press anywhere inside it opens the menu.
 * For the keyboard it must hold the focus or something that can: give it `tabIndex={0}` when nothing inside it is focusable.
 * The menu key and Shift+F10 then open the menu.
 */
export function ContextMenuTrigger({ className, ...props }: ContextMenuPrimitive.Trigger.Props) {
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      className={cn("focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
      {...props}
    />
  );
}

/**
 * The list. It opens at the pointer and moves to stay on screen.
 * It is a floating surface, so it turns to glass when the page's material asks for it.
 */
export function ContextMenuContent({ className, ...props }: ContextMenuPrimitive.Popup.Props) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Positioner className="z-50 outline-none">
        <ContextMenuPrimitive.Popup data-slot="context-menu" data-surface="floating" className={cn(MENU_CONTENT, className)} {...props} />
      </ContextMenuPrimitive.Positioner>
    </ContextMenuPrimitive.Portal>
  );
}

/** One action. Picking it runs `onClick` and closes the menu. `destructive` turns it red, `inset` lines it up with checkbox and radio items. */
export function ContextMenuItem(props: ComponentProps<typeof DropdownMenuItem>) {
  return <DropdownMenuItem data-slot="context-menu-item" {...props} />;
}

/** A setting that is on or off. Picking it flips it and leaves the menu open. */
export function ContextMenuCheckboxItem(props: ComponentProps<typeof DropdownMenuCheckboxItem>) {
  return <DropdownMenuCheckboxItem data-slot="context-menu-checkbox-item" {...props} />;
}

/** A set of radio items of which one is selected. */
export function ContextMenuRadioGroup(props: ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup data-slot="context-menu-radio-group" {...props} />;
}

/** One choice of a radio group. Picking it selects it and leaves the menu open. */
export function ContextMenuRadioItem(props: ComponentProps<typeof DropdownMenuRadioItem>) {
  return <DropdownMenuRadioItem data-slot="context-menu-radio-item" {...props} />;
}

/** Items that belong together. A `ContextMenuLabel` inside it gives the group its name. */
export function ContextMenuGroup(props: ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup data-slot="context-menu-group" {...props} />;
}

/** The heading of a group. It must sit inside a `ContextMenuGroup` or a `ContextMenuRadioGroup`, which it names. */
export function ContextMenuLabel(props: ComponentProps<typeof DropdownMenuLabel>) {
  return <DropdownMenuLabel data-slot="context-menu-label" {...props} />;
}

export function ContextMenuSeparator(props: ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator data-slot="context-menu-separator" {...props} />;
}

/** Key hint text at the end of a row. The menu does not listen for the keys. */
export function ContextMenuShortcut(props: ComponentProps<typeof DropdownMenuShortcut>) {
  return <DropdownMenuShortcut data-slot="context-menu-shortcut" {...props} />;
}

/** A menu inside the menu. `ContextMenuSubTrigger` is its row in the parent, `ContextMenuSubContent` its list. */
export function ContextMenuSub(props: ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub {...props} />;
}

export function ContextMenuSubTrigger(props: ComponentProps<typeof DropdownMenuSubTrigger>) {
  return <DropdownMenuSubTrigger data-slot="context-menu-sub-trigger" {...props} />;
}

export function ContextMenuSubContent(props: ComponentProps<typeof DropdownMenuSubContent>) {
  return <DropdownMenuSubContent data-slot="context-menu-sub-content" {...props} />;
}
