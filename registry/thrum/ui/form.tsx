"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentProps, type RefObject } from "react";
import { Form as FormPrimitive } from "@base-ui/react/form";

import { cn } from "@/lib/utils";
import { CircleAlertIcon } from "@/registry/thrum/icons/circle-alert";
import { play } from "@/registry/thrum/lib/thrum-sound";

/** One message, or several, for each field name that has a problem. An empty object means the values are fine. */
export type FormErrors = Record<string, string | string[]>;

export type FormProps = FormPrimitive.Props & {
  /** Play a soft error tone when a submit returns errors, if the visitor has sound on. */
  sound?: boolean;
};

// What the summary lists, and the element it hands back so the form can move the focus there.
const ErrorsContext = createContext<FormProps["errors"]>(undefined);
const BoxContext = createContext<RefObject<HTMLDivElement | null> | null>(null);

const messages = (errors: FormProps["errors"]) =>
  Object.entries(errors ?? {}).flatMap(([name, value]) => [value].flat().flatMap((message) => (message ? { name, message } : [])));

/**
 * A `<form>` that shows errors by field name. Check the values in `onFormSubmit` (by hand or with a schema library),
 * pass what is wrong as `errors`, and each `Field` with that `name` shows its message. A `FormSummary` lists them all and takes the focus.
 */
export function Form({ errors, sound = true, className, onFocus, onKeyDown, onPointerDown, onSubmitCapture, ...props }: FormProps) {
  const box = useRef<HTMLDivElement>(null);
  const prevErrors = useRef(errors);
  // After a failed submit the base form focuses the first invalid control and then selects its text, which focuses it
  // again, all in one go. With a summary in the form the focus belongs there instead, so the summary takes it back,
  // and lets go once the base form is done or the reader presses a key or a button.
  const holding = useRef(false);
  useEffect(() => {
    if (errors !== prevErrors.current) {
      prevErrors.current = errors;
      if (sound && messages(errors).length > 0) play("error");
    }
    if (!box.current) return;
    holding.current = true;
    box.current.focus();
  }, [errors, sound]);

  // A field drops its message once it is changed, and the base form does not ask for new errors while another field
  // still carries one. So at each submit the summary keeps only the entries whose control is still marked invalid.
  const [kept, setKept] = useState<{ of: FormProps["errors"]; names: string[] }>();
  const listed = errors && kept?.of === errors ? Object.fromEntries(kept.names.map((name) => [name, errors[name]])) : errors;

  return (
    <ErrorsContext value={listed}>
      <BoxContext value={box}>
        <FormPrimitive
          data-slot="form"
          errors={errors}
          className={cn("grid w-full min-w-0 gap-4", className)}
          onFocus={(event) => {
            if (holding.current && box.current && (event.target as Node) !== box.current) {
              box.current.focus();
              queueMicrotask(() => (holding.current = false));
            }
            onFocus?.(event);
          }}
          onKeyDown={(event) => {
            holding.current = false;
            onKeyDown?.(event);
          }}
          onPointerDown={(event) => {
            holding.current = false;
            onPointerDown?.(event);
          }}
          onSubmitCapture={(event) => {
            const controls = event.currentTarget.elements;
            const invalid = (name: string) => {
              const control = controls.namedItem(name);
              // What cannot be checked (a group of radios, a control with no name) stays listed.
              return !(control instanceof Element) || control.getAttribute("aria-invalid") === "true";
            };
            setKept({ of: errors, names: Object.keys(listed ?? {}).filter(invalid) });
            // If the base form refuses the submit it focuses the first invalid control: the summary takes that too.
            holding.current = true;
            onSubmitCapture?.(event);
          }}
          {...props}
        />
      </BoxContext>
    </ErrorsContext>
  );
}

export type FormSummaryProps = Omit<ComponentProps<"div">, "title" | "children"> & {
  /** The line above the list. */
  title?: string;
};

/**
 * The list of everything still wrong after the last submit. It is in the page only while the form has `errors` to list.
 * Each entry is a button that moves the focus to its field.
 */
export function FormSummary({ title = "There is a problem", className, ...props }: FormSummaryProps) {
  const box = useContext(BoxContext);
  const titleId = useId();
  // Outside a form there are no errors, so there is nothing to show.
  const list = messages(useContext(ErrorsContext));
  if (list.length === 0) return null;
  return (
    <div
      ref={box}
      data-slot="form-summary"
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn(
        "grid gap-1.5 rounded-md border border-destructive p-2.5 text-sm transition-[border-color] duration-150 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    >
      <p id={titleId} className="flex items-start gap-2 font-medium text-foreground">
        <CircleAlertIcon size={16} className="mt-0.5 flex-none text-destructive" />
        {title}
      </p>
      <ul className="grid gap-0.5 ps-5">
        {list.map(({ name, message }) => (
          <li key={`${name}: ${message}`}>
            <button
              type="button"
              className="min-h-6 cursor-pointer rounded-sm text-start text-foreground underline underline-offset-4 [overflow-wrap:anywhere] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              onClick={(event) => {
                // The first control in this form that carries the field's name.
                const field = event.currentTarget.form?.elements.namedItem(name);
                const control = field instanceof RadioNodeList ? field[0] : field;
                if (control instanceof HTMLElement) control.focus();
              }}
            >
              {message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
