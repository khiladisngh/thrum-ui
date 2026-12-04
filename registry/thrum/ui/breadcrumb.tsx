"use client";

import { Fragment, type ComponentProps, type ReactNode } from "react";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";

import { cn } from "@/lib/utils";
import { ChevronRightIcon } from "@/registry/thrum/icons/chevron-right";
import { MoreHorizontalIcon } from "@/registry/thrum/icons/more-horizontal";

export type BreadcrumbEntry = {
  /** The page's name. */
  label: string;
  /** Where it leads. The last entry is the current page and needs none. */
  href?: string;
};

export type BreadcrumbProps = ComponentProps<"nav"> & {
  /** The trail from the top level to the current page, in order. Use it instead of children; the last entry is the current page. */
  items?: readonly BreadcrumbEntry[];
  /** With `items`: the most entries shown at once, 2 or more. A longer trail keeps its first entry and its last ones and folds the middle into a menu. */
  maxItems?: number;
  /** With `items`: the mark between entries. */
  separator?: "chevron" | "slash";
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
// A long name is cut with an ellipsis. Its full text stays in `title`.
const LABEL = "block max-w-48 truncate rounded-sm";
const text = (children: ReactNode) => (typeof children === "string" ? children : undefined);

/**
 * The trail from the top of the site to the current page. Compose it from the parts below, or pass `items`
 * and let `maxItems` fold a long trail. It is a `<nav>` named "Breadcrumb" holding an ordered list.
 */
export function Breadcrumb({ items, maxItems, separator = "chevron", className, children, ...props }: BreadcrumbProps) {
  let trail = children;
  if (items) {
    // The first entry and the last ones stay; what lies between goes behind the ellipsis.
    const keep = Math.max(2, Math.floor(maxItems ?? items.length));
    const fold = items.length > keep;
    const hidden = fold ? items.slice(1, items.length - (keep - 1)) : [];
    const shown = fold ? [items[0], ...items.slice(items.length - (keep - 1))] : items;
    const mark = <BreadcrumbSeparator>{separator === "slash" ? "/" : undefined}</BreadcrumbSeparator>;
    trail = (
      <BreadcrumbList>
        {shown.map((entry, i) => (
          // The position is the key: two entries of a trail may share a name.
          <Fragment key={i}>
            {i > 0 && mark}
            {i === 1 && fold && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbEllipsis>
                    {hidden.map((entry, j) => (
                      <BreadcrumbEllipsisItem key={j} href={entry.href}>
                        {entry.label}
                      </BreadcrumbEllipsisItem>
                    ))}
                  </BreadcrumbEllipsis>
                </BreadcrumbItem>
                {mark}
              </>
            )}
            <BreadcrumbItem>
              {i === shown.length - 1 ? <BreadcrumbPage>{entry.label}</BreadcrumbPage> : <BreadcrumbLink href={entry.href}>{entry.label}</BreadcrumbLink>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    );
  }
  return (
    <nav data-slot="breadcrumb" aria-label="Breadcrumb" className={cn("min-w-0", className)} {...props}>
      {trail}
    </nav>
  );
}

/** The ordered list. It wraps onto more lines in a narrow container. */
export function BreadcrumbList({ className, ...props }: ComponentProps<"ol">) {
  return <ol data-slot="breadcrumb-list" className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground", className)} {...props} />;
}

/** One entry: it holds a `BreadcrumbLink`, a `BreadcrumbPage` or a `BreadcrumbEllipsis`. */
export function BreadcrumbItem({ className, ...props }: ComponentProps<"li">) {
  return <li data-slot="breadcrumb-item" className={cn("inline-flex max-w-full min-w-0 items-center", className)} {...props} />;
}

/** A link to a page higher up. A name longer than 192 pixels is cut, and its full text is in `title`. */
export function BreadcrumbLink({ className, title, children, ...props }: ComponentProps<"a">) {
  return (
    <a
      data-slot="breadcrumb-link"
      title={title ?? text(children)}
      className={cn(LABEL, "text-foreground/75 underline-offset-4 transition-[color] duration-150 ease-out hover:text-foreground hover:underline motion-reduce:transition-none", FOCUS, className)}
      {...props}
    >
      {children}
    </a>
  );
}

/** The current page: text, not a link, marked with `aria-current="page"`. */
export function BreadcrumbPage({ className, title, children, ...props }: ComponentProps<"span">) {
  return (
    <span data-slot="breadcrumb-page" aria-current="page" title={title ?? text(children)} className={cn(LABEL, "font-medium text-foreground", className)} {...props}>
      {children}
    </span>
  );
}

/** The mark between two entries: a chevron, or whatever you pass as children ("/"). Screen readers skip it. */
export function BreadcrumbSeparator({ className, children, ...props }: ComponentProps<"li">) {
  return (
    <li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" className={cn("inline-flex flex-none items-center text-foreground/55", className)} {...props}>
      {children ?? (
        <ChevronRightIcon size={14} className="rtl:rotate-180" />
      )}
    </li>
  );
}

export type BreadcrumbEllipsisProps = ComponentProps<"button"> & {
  /** The button's name for screen readers. */
  label?: string;
};

const DOTS = <MoreHorizontalIcon size={16} />;

/**
 * Three dots that stand for the entries left out. With `BreadcrumbEllipsisItem` children it is a button that opens them
 * in a menu; with none it is a plain mark.
 */
export function BreadcrumbEllipsis({ label = "Show hidden pages", className, children, ...props }: BreadcrumbEllipsisProps) {
  if (!children) {
    return (
      <span data-slot="breadcrumb-ellipsis" className={cn("grid size-7 place-items-center", className)}>
        {DOTS}
        <span className="sr-only">More</span>
      </span>
    );
  }
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger
        data-slot="breadcrumb-ellipsis"
        aria-label={label}
        className={cn(
          "grid size-7 cursor-pointer place-items-center rounded-md transition-[background-color,color] duration-150 ease-out hover:bg-accent hover:text-accent-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground motion-reduce:transition-none",
          FOCUS,
          className,
        )}
        {...props}
      >
        {DOTS}
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner sideOffset={4} align="start" className="z-50 outline-none">
          <MenuPrimitive.Popup
            data-slot="breadcrumb-menu"
            data-surface="floating"
            className={cn(
              "max-h-(--available-height) max-w-64 min-w-36 origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none",
              "transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:transition-none",
            )}
          >
            {children}
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

/** One hidden entry in the ellipsis menu. It is a link; following it closes the menu. */
export function BreadcrumbEllipsisItem({ className, ...props }: MenuPrimitive.LinkItem.Props) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="breadcrumb-ellipsis-item"
      closeOnClick
      className={cn(
        "flex min-h-8 cursor-default items-center rounded-sm px-2.5 py-1.5 text-sm [overflow-wrap:anywhere] outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}
