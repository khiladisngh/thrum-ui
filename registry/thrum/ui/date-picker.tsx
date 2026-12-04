"use client";

import { useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { CalendarIcon } from "@/registry/thrum/icons/calendar";
import { XIcon } from "@/registry/thrum/icons/x";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { buttonClass } from "@/registry/thrum/ui/button";
import { addDays, Calendar, isDayDisabled, isSameDay, type DisabledDays, type Weekday } from "@/registry/thrum/ui/calendar";
import { DateInput, type SegmentFieldSize } from "@/registry/thrum/ui/date-input";
import { IconButton } from "@/registry/thrum/ui/icon-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/thrum/ui/popover";

export type DatePickerProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** The date, when the parent holds it. Use it with onValueChange. */
  value?: Date | null;
  /** The date at first, when the picker holds it itself. */
  defaultValue?: Date | null;
  /** Called with the date when it is typed in full, picked, chosen from a preset or cleared. */
  onValueChange?: (value: Date | null) => void;
  /** The earliest valid date. Earlier days cannot be picked; a typed one marks the field invalid. */
  min?: Date | null;
  /** The latest valid date. */
  max?: Date | null;
  /** Days that cannot be picked in the calendar: a list of dates, or `{ dayOfWeek: [0, 6] }`. */
  disabledDays?: DisabledDays;
  /** The calendar's first column: 0 is Sunday, 1 Monday. Defaults to the locale's week. */
  weekStartsOn?: Weekday;
  /** Sets the segment order and the month and day names. */
  locale?: string;
  /** Today, for the calendar's mark and the presets. The picker never reads the clock itself. */
  today?: Date;
  /** Show Today, Tomorrow and In a week beside the calendar. Needs `today`. */
  presets?: boolean;
  /** Show a button that empties the field. */
  clearable?: boolean;
  /** `dropdown` gives the calendar a month and a year select, for dates far away such as a birth date. */
  captionLayout?: "label" | "dropdown";
  /** The field name in a form. A hidden input submits the date as 2026-12-03. */
  name?: string;
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: SegmentFieldSize;
  disabled?: boolean;
  required?: boolean;
  /** Mark the field invalid for a reason of your own. Out-of-range dates mark it on their own. */
  invalid?: boolean;
  /** Play the popover's open and close sounds and a click on a pick, if the visitor has sound on. */
  sound?: boolean;
};


/**
 * A date field with a calendar in a popover. Typing and picking set the same value. Name it with `aria-label` or
 * `aria-labelledby`, which go to the field; the calendar button is named by the date it holds.
 */
export function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  disabledDays,
  weekStartsOn,
  locale = "en-US",
  today,
  presets = false,
  clearable = false,
  captionLayout,
  name,
  size = "md",
  disabled = false,
  required = false,
  invalid = false,
  sound = true,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  ...props
}: DatePickerProps) {
  const [own, setOwn] = useState<Date | null>(defaultValue);
  const date = value !== undefined ? value : own;
  const [open, setOpen] = useState(false);
  // The month the calendar opens on: the date, else today, else the clock read at the moment of opening.
  const [openMonth, setOpenMonth] = useState<Date | undefined>(undefined);
  const panel = useRef<HTMLDivElement>(null);

  const change = (next: Date | null) => {
    if (isSameDay(next, date) || (next === null && date === null)) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const choose = (next: Date) => {
    change(next);
    setOpen(false); // a pick closes the panel without the closing sound: the pick made its own
  };

  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const shortcuts = today
    ? [
        { label: "Today", date: today },
        { label: "Tomorrow", date: addDays(today, 1) },
        { label: "In a week", date: addDays(today, 7) },
      ]
    : [];

  return (
    <div data-slot="date-picker" className={cn("flex w-full min-w-0 items-center gap-1", className)} {...props}>
      <DateInput
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        value={date}
        onValueChange={change}
        min={min}
        max={max}
        locale={locale}
        name={name}
        size={size}
        disabled={disabled}
        required={required}
        invalid={invalid}
        className="flex-1"
      />
      {clearable && (
        <IconButton
          aria-label="Clear date"
          variant="ghost"
          size={size}
          disabled={disabled || !date}
          onClick={() => {
            if (sound) play("remove");
            change(null);
          }}
        >
          <XIcon />
        </IconButton>
      )}
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) setOpenMonth(date ?? today ?? new Date());
          setOpen(next);
        }}
        sound={sound}
      >
        <PopoverTrigger
          data-slot="date-picker-trigger"
          data-surface="control"
          aria-label={date ? `Choose date, ${long.format(date)}` : "Choose date"}
          disabled={disabled}
          className={cn(buttonClass({ variant: "outline", size: "icon" }), size === "sm" ? "size-7" : size === "lg" ? "size-10" : "size-8", "[&_svg]:size-4")}
        >
          <CalendarIcon />
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose date"
          align="end"
          className="w-auto max-w-(--available-width) p-3"
          // Open onto the picked day (or today), the calendar's one tab stop, so the arrow keys work at once.
          initialFocus={() => panel.current?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]') ?? true}
        >
          <div ref={panel} data-slot="date-picker-panel" className="flex flex-col gap-3 sm:flex-row">
            {presets && shortcuts.length > 0 && (
              <div data-slot="date-picker-presets" className="flex flex-wrap gap-1 sm:w-28 sm:flex-col sm:border-e sm:pe-3">
                {shortcuts.map((shortcut) => (
                  <button
                    key={shortcut.label}
                    type="button"
                    aria-pressed={isSameDay(shortcut.date, date)}
                    disabled={isDayDisabled(shortcut.date, { min, max, disabledDays })}
                    className={cn(buttonClass({ variant: "ghost", size: "sm" }), "justify-start aria-pressed:bg-accent aria-pressed:text-accent-foreground")}
                    onClick={() => {
                      if (sound) play("select");
                      choose(shortcut.date);
                    }}
                  >
                    {shortcut.label}
                  </button>
                ))}
              </div>
            )}
            <Calendar
              value={date}
              defaultMonth={openMonth}
              onValueChange={(next) => next && choose(next)}
              min={min}
              max={max}
              disabledDays={disabledDays}
              weekStartsOn={weekStartsOn}
              locale={locale}
              today={today}
              captionLayout={captionLayout}
              sound={sound}
              surface={false}
              className="border-0 bg-transparent p-0"
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
