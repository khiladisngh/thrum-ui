"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";

import { cn } from "@/lib/utils";
import { Input } from "@/registry/thrum/ui/input";
import { Label } from "@/registry/thrum/ui/label";

/**
 * One control with its label, its description and its error message. The parts find each other: the label names the
 * control, the description and the error describe it, and the control is marked invalid while an error shows.
 * Give it a `name` inside a form, and a `validate` function or native constraints (`required`, `type`, `pattern`) to check the value.
 */
export function Field({ className, ...props }: FieldPrimitive.Root.Props) {
  // `group` lets the label dim when the field is disabled.
  return <FieldPrimitive.Root data-slot="field" className={cn("group grid w-full min-w-0 gap-1.5", className)} {...props} />;
}

export type FieldLabelProps = FieldPrimitive.Label.Props & {
  /** Adds an asterisk after the text, and the word "required" for screen readers. The control still needs its own `required` attribute. */
  required?: boolean;
};

/** The control's name. A press on it moves the focus to the control. */
export function FieldLabel({ required = false, render, ...props }: FieldLabelProps) {
  return <FieldPrimitive.Label data-slot="field-label" render={render ?? <Label required={required} />} {...props} />;
}

/**
 * The control. With no `render` it is the library's `Input`. Pass another control as an element to wire that one instead:
 * `render={<Textarea />}`, `render={<NativeSelect />}`. It receives the `id`, the name, `aria-describedby` and `aria-invalid`.
 */
export function FieldControl({ render, ...props }: FieldPrimitive.Control.Props) {
  return <FieldPrimitive.Control render={render ?? <Input data-slot="field-control" />} {...props} />;
}

/** A hint under the control, read after its name. */
export function FieldDescription({ className, ...props }: FieldPrimitive.Description.Props) {
  return <FieldPrimitive.Description data-slot="field-description" className={cn("text-sm text-muted-foreground [overflow-wrap:anywhere]", className)} {...props} />;
}

/**
 * The error message. It is in the page only while the field is invalid. With no children it prints the message from
 * `validate`, from the form's `errors`, or from the browser. `match` ties it to one kind of error, or with `true` shows it always.
 */
export function FieldError({ className, ...props }: FieldPrimitive.Error.Props) {
  return <FieldPrimitive.Error data-slot="field-error" className={cn("text-sm text-destructive [overflow-wrap:anywhere]", className)} {...props} />;
}
