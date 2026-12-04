"use client";

import { useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { CalendarRangeIcon } from "@/registry/thrum/icons/calendar-range";
import { useSize } from "@/registry/thrum/lib/thrum-chart";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { buttonClass } from "@/registry/thrum/ui/button";
import {
  addDays,
  addMonths,
  Calendar,
  compareDays,
  differenceInDays,
  endOfMonth,
  isDayDisabled,
  isSameDay,
  makeDate,
  startOfMonth,
  type DateRange,
  type DisabledDays,
  type Weekday,
} from "@/registry/thrum/ui/calendar";
import { DateInput, dateError, type SegmentFieldSize } from "@/registry/thrum/ui/date-input";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/thrum/ui/popover";

export type DateRangePreset = "last-7-days" | "last-30-days" | "this-month" | "last-month" | "year-to-date";

const PRESET_LABEL: Record<DateRangePreset, string> = {
  "last-7-days": "Last 7 days",
  "last-30-days": "Last 30 days",
  "this-month": "This month",
  "last-month": "Last month",
  "year-to-date": "Year to date",
};
const ALL_PRESETS = Object.keys(PRESET_LABEL) as DateRangePreset[];

/** The days a preset stands for, counted back from `today`, today included. "This month" runs from the 1st to today. */
export function presetRange(preset: DateRangePreset, today: Date): { from: Date; to: Date } {
  if (preset === "last-7-days") return { from: addDays(today, -6), to: today };
  if (preset === "last-30-days") return { from: addDays(today, -29), to: today };
  if (preset === "this-month") return { from: startOfMonth(today), to: today };
  if (preset === "last-month") return { from: startOfMonth(addMonths(startOfMonth(today), -1)), to: endOfMonth(addMonths(startOfMonth(today), -1)) };
  return { from: makeDate(today.getFullYear(), 0, 1), to: today };
}

const EMPTY: DateRange = { from: null, to: null };
const same = (a: DateRange, b: DateRange) => (a.from === b.from || isSameDay(a.from, b.from)) && (a.to === b.to || isSameDay(a.to, b.to));

export type DateRangePickerProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** The range, when the parent holds it. Use it with onValueChange. */
  value?: DateRange;
  /** The range at first, when the picker holds it itself. */
  defaultValue?: DateRange;
  /** Called with the range when it is applied: picked, chosen from a preset, or typed into either field. */
  onValueChange?: (value: DateRange) => void;
  /** The earliest day of a range. */
  min?: Date | null;
  /** The latest day of a range. */
  max?: Date | null;
  /** The longest range, in days, both ends counted. */
  maxDays?: number;
  /** Days that cannot start or end a range: a list of dates, or `{ dayOfWeek: [0, 6] }`. */
  disabledDays?: DisabledDays;
  /** The calendar's first column: 0 is Sunday, 1 Monday. Defaults to the locale's week. */
  weekStartsOn?: Weekday;
  /** Sets the segment order and the month and day names. */
  locale?: string;
  /** Today, for the calendar's mark and the presets. The picker never reads the clock itself. */
  today?: Date;
  /** The presets in the list beside the calendar, in order. An empty list hides it. Needs `today`. */
  presets?: readonly DateRangePreset[];
  /** Hold the range in the panel until Apply is pressed; Cancel drops it. Without it, the second day applies at once. */
  confirm?: boolean;
  /** The field names in a form. Hidden inputs submit both days as 2026-12-03. */
  startName?: string;
  endName?: string;
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: SegmentFieldSize;
  disabled?: boolean;
  /** Play the popover's open and close sounds and a click on each pick, if the visitor has sound on. */
  sound?: boolean;
};

/**
 * Two date fields, start and end, with a range calendar in a popover: two months side by side from 560 pixels of
 * container width, one below. Presets cover the usual reporting ranges. Name the group with `aria-label` or `aria-labelledby`.
 */
export function DateRangePicker({
  value,
  defaultValue = EMPTY,
  onValueChange,
  min,
  max,
  maxDays,
  disabledDays,
  weekStartsOn,
  locale = "en-US",
  today,
  presets = ALL_PRESETS,
  confirm = false,
  startName,
  endName,
  size = "md",
  disabled = false,
  sound = true,
  className,
  ...props
}: DateRangePickerProps) {
  const [own, setOwn] = useState<DateRange>(defaultValue);
  const range = value ?? own;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(EMPTY);
  const [month, setMonth] = useState<Date>(() => startOfMonth(range.from ?? today ?? makeDate(2000, 0, 1)));
  const [root, { width }] = useSize<HTMLDivElement>();
  const panel = useRef<HTMLDivElement>(null);
  const months = width >= 560 ? 2 : 1;

  const apply = (next: DateRange) => {
    if (same(next, range)) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  // Turn the calendar so that the range's end is in sight.
  const showRange = (next: DateRange) => {
    const end = next.to ?? next.from;
    if (end) setMonth(startOfMonth(addMonths(end, -(months - 1))));
  };

  const onOpenChange = (next: boolean) => {
    if (next) {
      setDraft(range);
      setMonth(startOfMonth(range.from ?? today ?? new Date()));
    }
    setOpen(next);
  };

  const pickDraft = (next: DateRange) => {
    setDraft(next);
    if (!confirm && next.from && next.to) {
      apply(next);
      setOpen(false); // the pick made its own sound: no closing sound
    }
  };

  const outOfReach = (r: { from: Date; to: Date }) =>
    isDayDisabled(r.from, { min, max, disabledDays }) || isDayDisabled(r.to, { min, max, disabledDays }) || Boolean(maxDays && differenceInDays(r.from, r.to) + 1 > maxDays);

  const long = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  const said = range.from && range.to ? `${long.formatRange(range.from, range.to)}, ${differenceInDays(range.from, range.to) + 1} days` : "";
  const endError =
    dateError(range.to, min, max) ??
    (range.from && range.to && compareDays(range.to, range.from) < 0 ? "before start" : null) ??
    (range.from && range.to && maxDays && differenceInDays(range.from, range.to) + 1 > maxDays ? "too long" : null);
  const shown = today ? presets : [];
  const dash = "text-muted-foreground";

  return (
    <div ref={root} data-slot="date-range-picker" role="group" className={cn("flex w-full min-w-0 flex-wrap items-center gap-1", className)} {...props}>
      <DateInput
        aria-label="Start date"
        value={range.from}
        onValueChange={(from) => apply({ ...range, from })}
        min={min}
        max={max}
        locale={locale}
        name={startName}
        size={size}
        disabled={disabled}
        className="min-w-28 flex-1 basis-28"
      />
      <span aria-hidden="true" className={dash}>
        –
      </span>
      <DateInput
        aria-label="End date"
        value={range.to}
        onValueChange={(to) => apply({ ...range, to })}
        min={min}
        max={max}
        locale={locale}
        name={endName}
        size={size}
        disabled={disabled}
        invalid={endError !== null}
        className="min-w-28 flex-1 basis-28"
      />
      <Popover open={open} onOpenChange={onOpenChange} sound={sound}>
        <PopoverTrigger
          data-slot="date-range-picker-trigger"
          data-surface="control"
          aria-label={said ? `Choose dates, ${said}` : "Choose dates"}
          disabled={disabled}
          className={cn(buttonClass({ variant: "outline", size: "icon" }), size === "sm" ? "size-7" : size === "lg" ? "size-10" : "size-8", "flex-none [&_svg]:size-4")}
        >
          <CalendarRangeIcon />
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose dates"
          align="end"
          className="w-auto max-w-(--available-width) p-3"
          initialFocus={() => panel.current?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]') ?? true}
        >
          <div ref={panel} data-slot="date-range-picker-panel" className="flex flex-col gap-3 sm:flex-row">
            {shown.length > 0 && today && (
              <div data-slot="date-range-picker-presets" className="flex flex-wrap gap-1 sm:w-32 sm:flex-none sm:flex-col sm:border-e sm:pe-3">
                {shown.map((preset) => {
                  const r = presetRange(preset, today);
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={same(r, draft)}
                      disabled={outOfReach(r)}
                      className={cn(buttonClass({ variant: "ghost", size: "sm" }), "justify-start aria-pressed:bg-accent aria-pressed:text-accent-foreground")}
                      onClick={() => {
                        if (sound) play("select");
                        showRange(r);
                        pickDraft(r);
                      }}
                    >
                      {PRESET_LABEL[preset]}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid gap-3">
              <Calendar
                mode="range"
                value={draft}
                onValueChange={pickDraft}
                month={month}
                onMonthChange={setMonth}
                numberOfMonths={months}
                min={min}
                max={max}
                maxDays={maxDays}
                disabledDays={disabledDays}
                weekStartsOn={weekStartsOn}
                locale={locale}
                today={today}
                sound={sound}
                surface={false}
                className="border-0 bg-transparent p-0"
              />
              {confirm && (
                <div data-slot="date-range-picker-footer" className="flex justify-end gap-2 border-t pt-3">
                  <PopoverClose className={buttonClass({ variant: "outline", size: "sm" })}>Cancel</PopoverClose>
                  <PopoverClose className={buttonClass({ size: "sm" })} disabled={!draft.from || !draft.to} onClick={() => apply(draft)}>
                    Apply
                  </PopoverClose>
                </div>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {/* The applied range, read once after it changes. */}
      <span className="sr-only" aria-live="polite">
        {said && `Selected ${said}.`}
      </span>
    </div>
  );
}
