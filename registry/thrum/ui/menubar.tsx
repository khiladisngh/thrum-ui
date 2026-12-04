"use client";

import { useContext, type ComponentProps } from "react";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar";

import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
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
  MenuSoundContext,
  type DropdownMenuContentProps,
  type DropdownMenuProps,
} from "@/registry/thrum/ui/dropdown-menu";

export type MenubarProps = MenubarPrimitive.Props & {
  /** Play a soft sound when a menu opens or the bar closes, a click when an item is picked and a pair of clicks when a checkbox item changes, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * A row of menus across the top of an app or an editor: File, Edit, View. It is one tab stop; the arrow keys move along it,
 * and once one menu is open they walk from menu to menu. Name it with an `aria-label`. It is a panel surface, its menus float.
 */
export function Menubar({ sound = true, className, ...props }: MenubarProps) {
  return (
    <MenuSoundContext.Provider value={sound}>
      <MenubarPrimitive
        data-slot="menubar"
        data-surface="panel"
        className={cn(
          "inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border bg-card p-1 text-card-foreground data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
          className,
        )}
        {...props}
      />
    </MenuSoundContext.Provider>
  );
}

/** One menu of the bar: a `MenubarTrigger` and a `MenubarContent`. It takes the sound setting from the bar. */
export function MenubarMenu(props: Omit<DropdownMenuProps, "sound">) {
  const sound = useContext(MenuSoundContext);
  return <DropdownMenu sound={sound} {...props} />;
}

/** The name of a menu on the bar. A press opens its menu; while one menu is open, pointing at another name opens that one. */
export function MenubarTrigger({ className, ...props }: MenuPrimitive.Trigger.Props) {
  return (
    <MenuPrimitive.Trigger
      data-slot="menubar-trigger"
      className={cn(
        "inline-flex h-8 cursor-default items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap outline-none select-none",
        "transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none",
        "hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "data-disabled:opacity-50 data-popup-open:bg-accent data-popup-open:text-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** The list of one menu. It opens under its name, 8 pixels below the bar. It is a floating surface. */
export function MenubarContent({ sideOffset = 8, ...props }: DropdownMenuContentProps) {
  return <DropdownMenuContent data-slot="menubar-content" sideOffset={sideOffset} {...props} />;
}

/** One action. Picking it runs `onClick` and closes the menu. `destructive` turns it red, `inset` lines it up with checkbox and radio items. */
export function MenubarItem(props: ComponentProps<typeof DropdownMenuItem>) {
  return <DropdownMenuItem data-slot="menubar-item" {...props} />;
}

/** A setting that is on or off. Picking it flips it and leaves the menu open. */
export function MenubarCheckboxItem(props: ComponentProps<typeof DropdownMenuCheckboxItem>) {
  return <DropdownMenuCheckboxItem data-slot="menubar-checkbox-item" {...props} />;
}

/** A set of radio items of which one is selected. */
export function MenubarRadioGroup(props: ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup data-slot="menubar-radio-group" {...props} />;
}

/** One choice of a radio group. Picking it selects it and leaves the menu open. */
export function MenubarRadioItem(props: ComponentProps<typeof DropdownMenuRadioItem>) {
  return <DropdownMenuRadioItem data-slot="menubar-radio-item" {...props} />;
}

/** Items that belong together. A `MenubarLabel` inside it gives the group its name. */
export function MenubarGroup(props: ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup data-slot="menubar-group" {...props} />;
}

/** The heading of a group. It must sit inside a `MenubarGroup` or a `MenubarRadioGroup`, which it names. */
export function MenubarLabel(props: ComponentProps<typeof DropdownMenuLabel>) {
  return <DropdownMenuLabel data-slot="menubar-label" {...props} />;
}

export function MenubarSeparator(props: ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator data-slot="menubar-separator" {...props} />;
}

/** Key hint text at the end of a row. The menu does not listen for the keys. */
export function MenubarShortcut(props: ComponentProps<typeof DropdownMenuShortcut>) {
  return <DropdownMenuShortcut data-slot="menubar-shortcut" {...props} />;
}

/** A menu inside a menu. `MenubarSubTrigger` is its row in the parent, `MenubarSubContent` its list. */
export function MenubarSub(props: ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub {...props} />;
}

export function MenubarSubTrigger(props: ComponentProps<typeof DropdownMenuSubTrigger>) {
  return <DropdownMenuSubTrigger data-slot="menubar-sub-trigger" {...props} />;
}

export function MenubarSubContent(props: ComponentProps<typeof DropdownMenuSubContent>) {
  return <DropdownMenuSubContent data-slot="menubar-sub-content" {...props} />;
}
