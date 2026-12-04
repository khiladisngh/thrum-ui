"use client";

import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, type InputGroupSize } from "@/registry/thrum/ui/input-group";
import { SearchIcon } from "@/registry/thrum/icons/search";
import { XIcon } from "@/registry/thrum/icons/x";

export type SearchFieldProps = Omit<ComponentProps<"input">, "type" | "size"> & {
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: InputGroupSize;
  /** Called with the text on every change, including when it is cleared. */
  onValueChange?: (value: string) => void;
  /** Called with the text when Enter is pressed in the field. */
  onSearch?: (value: string) => void;
  /** A search is running: the magnifier becomes a spinner and the field is announced as busy. */
  loading?: boolean;
  /** A key hint at the end of the empty field, such as "/". It is only a hint: binding the key is up to the page. */
  shortcut?: string;
  /** The name of the clear button. */
  clearLabel?: string;
  /** Play subtle sounds when submitting a search or clearing the query, if the visitor has sound on. */
  sound?: boolean;
};

/** Empties a field the way typing would, so `onChange`, a form and a parent that holds the value all hear it. */
function clear(input: HTMLInputElement | null | undefined) {
  if (!input) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
}

/**
 * A search box: a magnifier, the text, and a button that clears it. It is a native search input inside a search landmark.
 * Name it with a `<label>` or an `aria-label`. Enter reports the text through `onSearch`; Escape clears it.
 */
export function SearchField({ size, onValueChange, onSearch, loading = false, shortcut, clearLabel = "Clear search", sound = true, className, value, defaultValue, disabled, readOnly, onChange, onKeyDown, ...props }: SearchFieldProps) {
  // Only whether there is text is kept, and only for a field that holds its own value.
  const [typed, setTyped] = useState(() => String(defaultValue ?? "") !== "");
  const filled = value !== undefined ? String(value) !== "" : typed;
  const clearable = filled && !disabled && !readOnly;

  return (
    <div data-slot="search-field" role="search" aria-busy={loading || undefined} className={cn("w-full min-w-0", className)}>
      <InputGroup size={size}>
        <InputGroupAddon>
          {loading ? (
            <svg viewBox="0 0 24 24" className="animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <path d="M12 3.75a8.25 8.25 0 1 0 8.25 8.25" />
            </svg>
          ) : (
            <SearchIcon size={16} />
          )}
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          enterKeyHint="search"
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          // The browser's own clear cross is hidden: the button after the field does that job in every browser.
          className="[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
          onChange={(event) => {
            setTyped(event.target.value !== "");
            onChange?.(event);
            onValueChange?.(event.target.value);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            // Enter that confirms a word in an input method is not a search.
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              if (sound && event.currentTarget.value.trim() !== "") play("select");
              onSearch?.(event.currentTarget.value);
            } else if (event.key === "Escape" && clearable) {
              // This Escape is used up: a dialog around the field stays open.
              event.preventDefault();
              event.stopPropagation();
              if (sound) play("tick");
              clear(event.currentTarget);
            }
          }}
          {...props}
        />
        {clearable ? (
          <InputGroupAddon>
            <InputGroupButton
              aria-label={clearLabel}
              sound={false}
              onClick={(event) => {
                if (sound) play("tick");
                clear(event.currentTarget.closest('[data-slot="input-group"]')?.querySelector("input"));
              }}
            >
              <XIcon size={16} />
            </InputGroupButton>
          </InputGroupAddon>
        ) : (
          shortcut && (
            <InputGroupAddon>
              <kbd aria-hidden="true" className="rounded-sm border bg-muted px-1.5 font-sans text-xs leading-5 text-muted-foreground">
                {shortcut}
              </kbd>
            </InputGroupAddon>
          )
        )}
      </InputGroup>
    </div>
  );
}
