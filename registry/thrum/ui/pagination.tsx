"use client";

import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { buttonClass } from "@/registry/thrum/ui/button";
import { NativeSelect, NativeSelectOption } from "@/registry/thrum/ui/native-select";
import { ChevronLeftIcon } from "@/registry/thrum/icons/chevron-left";
import { ChevronRightIcon } from "@/registry/thrum/icons/chevron-right";
import { ChevronsLeftIcon } from "@/registry/thrum/icons/chevrons-left";
import { ChevronsRightIcon } from "@/registry/thrum/icons/chevrons-right";

export type PageRangeItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * The page buttons to draw: the first page, the last page, the current page with `siblings` pages on each side,
 * and an ellipsis for every gap of two pages or more. Once there are more pages than fit, the list always has
 * `siblings * 2 + 5` entries, so the buttons do not jump about as the reader moves.
 */
export function pageRange(page: number, pageCount: number, siblings = 1): PageRangeItem[] {
  const count = Number.isFinite(pageCount) ? Math.max(0, Math.floor(pageCount)) : 0;
  const around = Number.isFinite(siblings) ? Math.max(0, Math.floor(siblings)) : 1;
  if (count <= around * 2 + 5) return Array.from({ length: count }, (_, i) => i + 1);
  const current = Number.isFinite(page) ? Math.min(count, Math.max(1, Math.floor(page))) : 1;
  // The run around the current page, held far enough from both ends that the list keeps its length.
  const from = Math.max(Math.min(current - around, count - around * 2 - 2), 3);
  const to = Math.min(Math.max(current + around, around * 2 + 3), count - 2);
  const run = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  // A gap of one page shows that page: an ellipsis would take the same room and say less.
  return [1, from > 3 ? "ellipsis-start" : 2, ...run, to < count - 2 ? "ellipsis-end" : count - 1, count];
}

export type PaginationSize = "sm" | "md" | "lg";

export type PaginationProps = ComponentProps<"nav"> & {
  /** How many pages there are. */
  pageCount: number;
  /** The current page, counted from 1, when the parent holds it. Use with `onPageChange`. */
  page?: number;
  /** The page shown at first, when the pagination holds it itself. */
  defaultPage?: number;
  /** Called with the new page when the reader picks one. */
  onPageChange?: (page: number) => void;
  /** How many page buttons to keep on each side of the current page. */
  siblings?: number;
  /** Add buttons that jump to the first and the last page. */
  showFirstLast?: boolean;
  /** `true` always shows "Page 3 of 12" instead of the numbered buttons, `false` never does, and `"auto"` does so while the pagination is under 448 pixels wide. */
  compact?: boolean | "auto";
  /** The size of every button: `sm` is 28 pixels, `md` 32, `lg` 40. */
  size?: PaginationSize;
  /** The choices of the "Rows per page" select. Leave it out to draw no select. */
  pageSizeOptions?: readonly number[];
  /** The selected page size, when the parent holds it. Use with `onPageSizeChange`. */
  pageSize?: number;
  /** The page size selected at first, when the pagination holds it itself. The default is the first option. */
  defaultPageSize?: number;
  /** Called with the new page size. The page goes back to 1, and you pass the new `pageCount`. */
  onPageSizeChange?: (pageSize: number) => void;
  /** Play a soft click when the reader picks a page, if the visitor has sound on. */
  sound?: boolean;
};

const BOX: Record<PaginationSize, string> = {
  sm: "h-7 min-w-7 px-1.5 text-xs",
  md: "h-8 min-w-8 px-2 text-sm",
  lg: "h-10 min-w-10 px-2.5 text-sm",
};
// A button at either end stays focusable when there is nowhere to go: a disabled one would drop the focus to the page.
const INERT = "aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-foreground";

/**
 * Page navigation: previous and next, numbered pages with ellipses, and an optional "Rows per page" select.
 * It is a `<nav>` named "Pagination". It is its own size container, so a narrow one shows "Page 3 of 12" instead of the numbers.
 */
export function Pagination({
  pageCount,
  page,
  defaultPage = 1,
  onPageChange,
  siblings = 1,
  showFirstLast = false,
  compact = "auto",
  size = "md",
  pageSizeOptions,
  pageSize,
  defaultPageSize,
  onPageSizeChange,
  sound = true,
  className,
  ...props
}: PaginationProps) {
  const [innerPage, setInnerPage] = useState(defaultPage);
  const [innerSize, setInnerSize] = useState(defaultPageSize ?? pageSizeOptions?.[0]);
  const count = Number.isFinite(pageCount) ? Math.max(1, Math.floor(pageCount)) : 1;
  const clamp = (value: number) => (Number.isFinite(value) ? Math.min(count, Math.max(1, Math.floor(value))) : 1);
  const current = clamp(page ?? innerPage);
  const rows = pageSize ?? innerSize;

  const go = (next: number) => {
    const target = clamp(next);
    if (target === current) return;
    setInnerPage(target);
    onPageChange?.(target);
    if (sound) play("select");
  };

  const arrow = (Glyph: typeof ChevronLeftIcon, label: string, target: number) => (
    <li>
      <button
        type="button"
        aria-label={label}
        aria-disabled={clamp(target) === current || undefined}
        onClick={() => go(target)}
        className={cn(buttonClass({ variant: "ghost" }), BOX[size], "px-0", INERT)}
      >
        <Glyph size={16} className="rtl:rotate-180" />
      </button>
    </li>
  );

  return (
    <nav data-slot="pagination" aria-label="Pagination" className={cn("@container/pagination w-full min-w-0", className)} {...props}>
      <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-2", pageSizeOptions?.length ? "justify-between" : "justify-center")}>
        {pageSizeOptions && pageSizeOptions.length > 0 && (
          <label data-slot="pagination-page-size" className="flex items-center gap-2 text-sm whitespace-nowrap text-muted-foreground">
            Rows per page
            <NativeSelect
              size={size}
              className="w-20"
              value={rows}
              onChange={(event) => {
                const next = Number(event.target.value);
                setInnerSize(next);
                onPageSizeChange?.(next);
                // Page 7 of the old size is somewhere else in the new one: start again at the top.
                if (current !== 1) {
                  setInnerPage(1);
                  onPageChange?.(1);
                }
              }}
            >
              {pageSizeOptions.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {option}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        )}
        <ul data-slot="pagination-list" className="flex flex-wrap items-center gap-1">
          {showFirstLast && arrow(ChevronsLeftIcon, "First page", 1)}
          {arrow(ChevronLeftIcon, "Previous page", current - 1)}
          {compact !== true &&
            pageRange(current, count, siblings).map((item) =>
              typeof item === "number" ? (
                <li key={item} className={cn(compact === "auto" && "hidden @md/pagination:block")}>
                  <button
                    type="button"
                    data-surface={item === current ? "accent" : undefined}
                    aria-label={`Page ${item}`}
                    aria-current={item === current ? "page" : undefined}
                    onClick={() => go(item)}
                    className={cn(buttonClass({ variant: item === current ? "primary" : "ghost" }), BOX[size], "tabular-nums")}
                  >
                    {item}
                  </button>
                </li>
              ) : (
                <li key={item} aria-hidden="true" className={cn("place-items-center text-muted-foreground", BOX[size], compact === "auto" ? "hidden @md/pagination:grid" : "grid")}>
                  …
                </li>
              ),
            )}
          {compact !== false && (
            // The same words are in the live line below, so a screen reader hears them once.
            <li aria-hidden="true" data-slot="pagination-status" className={cn("px-2 text-sm whitespace-nowrap tabular-nums", compact === "auto" && "@md/pagination:hidden")}>
              Page {current} of {count}
            </li>
          )}
          {arrow(ChevronRightIcon, "Next page", current + 1)}
          {showFirstLast && arrow(ChevronsRightIcon, "Last page", count)}
        </ul>
      </div>
      {/* Read out when the page changes: the focus stays on the button that was pressed. */}
      <p className="sr-only" aria-live="polite">
        Page {current} of {count}
      </p>
    </nav>
  );
}
