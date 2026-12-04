"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { buttonClass } from "@/registry/thrum/ui/button";
import { Checkbox } from "@/registry/thrum/ui/checkbox";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuTrigger } from "@/registry/thrum/ui/dropdown-menu";
import { Pagination } from "@/registry/thrum/ui/pagination";
import { Skeleton } from "@/registry/thrum/ui/skeleton";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, type TableDensity } from "@/registry/thrum/ui/table";
import { ArrowDownIcon } from "@/registry/thrum/icons/arrow-down";
import { ArrowUpIcon } from "@/registry/thrum/icons/arrow-up";
import { ColumnsIcon } from "@/registry/thrum/icons/columns";
import { ChevronsUpDownIcon } from "@/registry/thrum/icons/chevrons-up-down";

/** A cell value. Dates are ISO strings or milliseconds since 1970. Missing is `null`. */
export type DataTableValue = string | number | null;

/** One row: a unique `id` and one value per column key. */
export type DataTableRow = { id: string; [key: string]: DataTableValue };

export type DataTableColumn = {
  /** The key of the value in each row. */
  key: string;
  /** The column heading. */
  header: string;
  /** How values compare and print. `number` and `date` columns align to the end. */
  type?: "text" | "number" | "date";
  /** `Intl.NumberFormatOptions` for a number column, `Intl.DateTimeFormatOptions` for a date column. Dates print in UTC unless `timeZone` is set. */
  format?: Intl.NumberFormatOptions | Intl.DateTimeFormatOptions;
  /** The heading sorts the rows. */
  sortable?: boolean;
  /** The column is listed in the column menu and can be hidden. */
  hideable?: boolean;
  /** Classes for the column's cells: a width, a weight. */
  className?: string;
};

export type SortDirection = "asc" | "desc";
/** One sort key. A list of them sorts by the first, then the second, and so on. */
export type SortRule = { key: string; direction: SortDirection };

const COLLATOR = new Intl.Collator("en-US", { numeric: true, sensitivity: "base" });

function sortable(value: DataTableValue, type: DataTableColumn["type"]): number | string | null {
  if (value === null || value === "") return null;
  if (type === "number") return typeof value === "number" ? (Number.isFinite(value) ? value : null) : Number.isFinite(Number(value)) ? Number(value) : null;
  if (type === "date") {
    const time = typeof value === "number" ? value : Date.parse(value);
    return Number.isFinite(time) ? time : null;
  }
  return String(value);
}

/**
 * The rows in the order of `sort`: by the first rule, then the next for ties, and so on. Rows that tie on every rule
 * keep their order (the sort is stable), and a missing value goes last in either direction. The input is not changed.
 */
export function sortRows<Row extends DataTableRow>(rows: readonly Row[], sort: readonly SortRule[], columns: readonly Pick<DataTableColumn, "key" | "type">[]): Row[] {
  const rules = sort
    .map((rule) => ({ ...rule, type: columns.find((column) => column.key === rule.key)?.type ?? "text" }))
    .filter((rule) => columns.some((column) => column.key === rule.key));
  if (rules.length === 0) return [...rows];
  const keyed = rows.map((row, index) => ({ row, index, keys: rules.map((rule) => sortable(row[rule.key] ?? null, rule.type)) }));
  keyed.sort((a, b) => {
    for (let i = 0; i < rules.length; i++) {
      const x = a.keys[i];
      const y = b.keys[i];
      if (x === y) continue;
      if (x === null) return 1;
      if (y === null) return -1;
      const order = typeof x === "number" && typeof y === "number" ? x - y : COLLATOR.compare(String(x), String(y));
      if (order !== 0) return rules[i].direction === "asc" ? order : -order;
    }
    return a.index - b.index;
  });
  return keyed.map((entry) => entry.row);
}

/**
 * The sort after a press on the heading of `key`. Each press steps that column through ascending, descending and
 * unsorted. Without `multi` the column becomes the only sort key; with it (Shift held) the other keys stay.
 */
export function nextSort(sort: readonly SortRule[], key: string, multi = false): SortRule[] {
  const current = sort.find((rule) => rule.key === key);
  const next: SortRule | null = !current ? { key, direction: "asc" } : current.direction === "asc" ? { key, direction: "desc" } : null;
  if (!multi) return next ? [next] : [];
  if (!current) return [...sort, next!];
  return next ? sort.map((rule) => (rule.key === key ? next : rule)) : sort.filter((rule) => rule.key !== key);
}

const formatters = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

/** A cell's text: numbers and dates through `Intl`, a missing value as a dash. */
export function formatCell(value: DataTableValue, column: Pick<DataTableColumn, "type" | "format">, locale = "en-US"): string {
  const key = sortable(value, column.type);
  if (key === null) return "–";
  if (column.type !== "number" && column.type !== "date") return String(key);
  const id = `${column.type}|${locale}|${JSON.stringify(column.format ?? {})}`;
  let formatter = formatters.get(id);
  if (!formatter) {
    formatter =
      column.type === "number"
        ? new Intl.NumberFormat(locale, column.format as Intl.NumberFormatOptions)
        : new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...(column.format as Intl.DateTimeFormatOptions) });
    formatters.set(id, formatter);
  }
  return formatter.format(key as number);
}

export type DataTableProps = {
  /** The columns, in order. */
  columns: readonly DataTableColumn[];
  /** The rows. Each needs a unique `id`. */
  rows: readonly DataTableRow[];
  /** What the table holds, shown above it. It names the table. */
  caption: string;
  /** The sort, when the parent holds it. Use with `onSortChange`. */
  sort?: readonly SortRule[];
  /** The sort at first, when the table holds it itself. */
  defaultSort?: readonly SortRule[];
  /** Called with the new sort when a heading is pressed. */
  onSortChange?: (sort: SortRule[]) => void;
  /** Add a checkbox to every row and one in the header for the rows of the page. */
  selectable?: boolean;
  /** The ids of the selected rows, when the parent holds them. Use with `onSelectedIdsChange`. */
  selectedIds?: readonly string[];
  /** The ids selected at first, when the table holds them itself. */
  defaultSelectedIds?: readonly string[];
  /** Called with every selected id when the selection changes. */
  onSelectedIdsChange?: (ids: string[]) => void;
  /** The current page, counted from 1, when the parent holds it. Use with `onPageChange`. */
  page?: number;
  /** The page shown at first, when the table holds it itself. */
  defaultPage?: number;
  /** Called with the new page. */
  onPageChange?: (page: number) => void;
  /** Rows on a page, when the parent holds it. `Infinity` shows every row and no pagination. */
  pageSize?: number;
  /** Rows on a page at first, when the table holds it itself. */
  defaultPageSize?: number;
  /** Called with the new page size from the "Rows per page" select. */
  onPageSizeChange?: (pageSize: number) => void;
  /** The choices of a "Rows per page" select under the table. Leave it out for no select. */
  pageSizeOptions?: readonly number[];
  /** Show a "Columns" menu that hides and shows the `hideable` columns. */
  columnMenu?: boolean;
  /** The keys of the hidden columns, when the parent holds them. Use with `onHiddenColumnsChange`. */
  hiddenColumns?: readonly string[];
  /** The keys hidden at first, when the table holds them itself. */
  defaultHiddenColumns?: readonly string[];
  /** Called with every hidden key when the column menu changes. */
  onHiddenColumnsChange?: (keys: string[]) => void;
  /** Rows are on their way: placeholder rows replace the body and the table is marked busy. */
  loading?: boolean;
  /** Shown in the body when there are no rows. */
  emptyLabel?: string;
  /** `compact` rows are 32 pixels tall, `normal` rows 40. */
  density?: TableDensity;
  /** Shade every second row. */
  striped?: boolean;
  /** Keep the header in view while the body scrolls. Give the frame a height with `containerClassName`. */
  stickyHeader?: boolean;
  /** Classes for the table's scrolling frame, such as `max-h-96`. */
  containerClassName?: string;
  /** The locale that prints numbers and dates and compares text. */
  locale?: string;
  /** Play a click when the sort changes and a pair of clicks when a row is selected or cleared, if the visitor has sound on. */
  sound?: boolean;
  /** Classes for the root, merged last. */
  className?: string;
};

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;
const NUMERIC = (column: DataTableColumn) => column.type === "number" || column.type === "date";

/**
 * A table driven by `columns` and `rows`: headings that sort (Shift adds a second key), rows that can be selected,
 * pages, a menu that hides columns, loading and empty states. It is built on the `table` parts and needs no table library.
 */
export function DataTable({
  columns,
  rows,
  caption,
  sort: sortProp,
  defaultSort = [],
  onSortChange,
  selectable = false,
  selectedIds,
  defaultSelectedIds = [],
  onSelectedIdsChange,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  pageSize: pageSizeProp,
  defaultPageSize = 10,
  onPageSizeChange,
  pageSizeOptions,
  columnMenu = false,
  hiddenColumns,
  defaultHiddenColumns = [],
  onHiddenColumnsChange,
  loading = false,
  emptyLabel = "No data",
  density = "normal",
  striped = false,
  stickyHeader = false,
  containerClassName,
  locale = "en-US",
  sound = true,
  className,
}: DataTableProps) {
  const [innerSort, setInnerSort] = useState<readonly SortRule[]>(defaultSort);
  const [innerSelected, setInnerSelected] = useState<readonly string[]>(defaultSelectedIds);
  const [innerPage, setInnerPage] = useState(defaultPage);
  const [innerSize, setInnerSize] = useState(defaultPageSize);
  const [innerHidden, setInnerHidden] = useState<readonly string[]>(defaultHiddenColumns);

  const sort = sortProp ?? innerSort;
  const selected = new Set(selectedIds ?? innerSelected);
  const hidden = new Set(hiddenColumns ?? innerHidden);
  const size = Math.max(1, pageSizeProp ?? innerSize);
  const visible = columns.filter((column) => !hidden.has(column.key));
  const sorted = sortRows(rows, sort, columns);
  const pageCount = Number.isFinite(size) ? Math.max(1, Math.ceil(sorted.length / size)) : 1;
  const page = Math.min(pageCount, Math.max(1, Math.floor(pageProp ?? innerPage) || 1));
  const shown = Number.isFinite(size) ? sorted.slice((page - 1) * size, page * size) : sorted;

  const setSort = (next: SortRule[]) => {
    setInnerSort(next);
    onSortChange?.(next);
    if (sound) play("select");
  };
  const setSelected = (next: Set<string>) => {
    const ids = rows.filter((row) => next.has(row.id)).map((row) => row.id);
    setInnerSelected(ids);
    onSelectedIdsChange?.(ids);
  };
  const setPage = (next: number) => {
    setInnerPage(next);
    onPageChange?.(next);
  };

  const pageIds = shown.map((row) => row.id);
  const onPage = pageIds.filter((id) => selected.has(id)).length;
  const label = (row: DataTableRow) => formatCell(row[visible[0]?.key ?? "id"] ?? row.id, visible[0] ?? {}, locale);
  const span = visible.length + (selectable ? 1 : 0);
  const hideable = columns.filter((column) => column.hideable);

  return (
    <div
      data-slot="data-table"
      data-surface="panel"
      className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-card-foreground", className)}
    >
      {(selectable || (columnMenu && hideable.length > 0)) && (
        <div data-slot="data-table-toolbar" className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {selectable ? `${selected.size} of ${rows.length} selected` : ""}
          </p>
          {columnMenu && hideable.length > 0 && (
            <DropdownMenu sound={sound}>
              <DropdownMenuTrigger className={cn(buttonClass({ variant: "outline", size: "sm" }), "ms-auto gap-1.5")}>
                <ColumnsIcon size={16} />
                Columns
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuLabel inset>Show columns</DropdownMenuLabel>
                  {hideable.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.key}
                      checked={!hidden.has(column.key)}
                      // The last visible column stays: a table with no columns says nothing.
                      disabled={!hidden.has(column.key) && visible.length === 1}
                      onCheckedChange={(checked) => {
                        const next = new Set(hidden);
                        if (checked) next.delete(column.key);
                        else next.add(column.key);
                        const keys = columns.filter((c) => next.has(c.key)).map((c) => c.key);
                        setInnerHidden(keys);
                        onHiddenColumnsChange?.(keys);
                      }}
                    >
                      {column.header}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
      <Table
        density={density}
        striped={striped}
        stickyHeader={stickyHeader}
        containerClassName={cn("rounded-none border-0 bg-transparent", containerClassName)}
        aria-busy={loading || undefined}
      >
        <TableCaption>{caption}</TableCaption>
        <TableHeader>
          <TableRow>
            {selectable && (
              <TableHead>
                <Checkbox
                  aria-label="Select all rows on this page"
                  sound={sound}
                  disabled={loading || pageIds.length === 0}
                  checked={pageIds.length > 0 && onPage === pageIds.length}
                  indeterminate={onPage > 0 && onPage < pageIds.length}
                  onCheckedChange={(checked) => {
                    const next = new Set(selected);
                    for (const id of pageIds) {
                      if (checked) next.add(id);
                      else next.delete(id);
                    }
                    setSelected(next);
                  }}
                />
              </TableHead>
            )}
            {visible.map((column) => {
              const at = sort.findIndex((rule) => rule.key === column.key);
              const rule = at >= 0 ? sort[at] : null;
              // One heading carries aria-sort: the first key. The others say their place in words.
              const ariaSort = at === 0 && rule ? ARIA_SORT[rule.direction] : column.sortable ? "none" : undefined;
              return (
                <TableHead key={column.key} numeric={NUMERIC(column)} aria-sort={ariaSort} className={cn(column.sortable && "px-1.5", column.className)}>
                  {column.sortable ? (
                    <button
                      type="button"
                      data-slot="data-table-sort"
                      onClick={(event) => setSort(nextSort(sort, column.key, event.shiftKey))}
                      className={cn(
                        "inline-flex h-7 max-w-full cursor-pointer items-center gap-1 rounded-sm px-1.5 font-medium whitespace-nowrap hover:bg-accent hover:text-accent-foreground",
                        "transition-[background-color,color] duration-150 ease-out motion-reduce:transition-none",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        rule && "text-foreground",
                        NUMERIC(column) && "flex-row-reverse",
                      )}
                    >
                      {column.header}
                      {rule?.direction === "asc" ? (
                        <ArrowUpIcon size={14} className="flex-none" />
                      ) : rule?.direction === "desc" ? (
                        <ArrowDownIcon size={14} className="flex-none" />
                      ) : (
                        <ChevronsUpDownIcon size={14} className="flex-none opacity-60" />
                      )}
                      {rule && sort.length > 1 && (
                        <span className="text-[0.6875rem] leading-none tabular-nums" aria-hidden="true">
                          {at + 1}
                        </span>
                      )}
                      {rule && at > 0 && <span className="sr-only">{`, sorted ${rule.direction === "asc" ? "ascending" : "descending"}, key ${at + 1}`}</span>}
                    </button>
                  ) : (
                    column.header
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: Math.min(Number.isFinite(size) ? size : 5, 5) }, (_, i) => (
              <TableRow key={`loading-${i}`} aria-hidden="true">
                {selectable && (
                  <TableCell>
                    <Skeleton className="size-4 rounded-[min(var(--radius-sm),5px)]" />
                  </TableCell>
                )}
                {visible.map((column) => (
                  <TableCell key={column.key}>
                    <Skeleton className={cn("h-3 rounded-sm", NUMERIC(column) ? "ms-auto w-12" : "w-24 max-w-full")} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : shown.length === 0 ? (
            <TableRow>
              <TableCell colSpan={Math.max(1, span)} className="h-24 text-center text-muted-foreground">
                {emptyLabel}
              </TableCell>
            </TableRow>
          ) : (
            shown.map((row) => {
              const on = selected.has(row.id);
              return (
                <TableRow key={row.id} selected={selectable ? on : undefined}>
                  {selectable && (
                    <TableCell>
                      <Checkbox
                        aria-label={`Select ${label(row)}`}
                        sound={sound}
                        checked={on}
                        onCheckedChange={(checked) => {
                          const next = new Set(selected);
                          if (checked) next.add(row.id);
                          else next.delete(row.id);
                          setSelected(next);
                        }}
                      />
                    </TableCell>
                  )}
                  {visible.map((column) => (
                    <TableCell key={column.key} numeric={NUMERIC(column)} className={column.className}>
                      {formatCell(row[column.key] ?? null, column, locale)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      {Number.isFinite(size) && (pageCount > 1 || pageSizeOptions) && (
        <div className="border-t px-3 py-2">
          <Pagination
            pageCount={pageCount}
            page={page}
            onPageChange={setPage}
            pageSizeOptions={pageSizeOptions}
            pageSize={size}
            onPageSizeChange={(next) => {
              setInnerSize(next);
              onPageSizeChange?.(next);
            }}
            sound={sound}
          />
        </div>
      )}
    </div>
  );
}
