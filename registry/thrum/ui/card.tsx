"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * A bordered surface that groups one subject: a metric, a form, a setting.
 * Build it from the parts below. It is a panel surface, so it turns to glass when the page's material asks for it.
 */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card" data-surface="panel" className={cn("flex flex-col gap-4 rounded-lg border bg-card py-4 text-card-foreground", className)} {...props} />;
}

/** Title and description, with room on the right for a `CardAction`. */
export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 px-4", className)} {...props} />;
}

/** The card's name. A `<div>`: put an `<h3>` inside it when the card is a section of the page. */
export function CardTitle({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("col-start-1 text-base leading-5 font-semibold", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("col-start-1 text-sm text-muted-foreground", className)} {...props} />;
}

/** A button or menu in the top right corner of the header. */
export function CardAction({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn("col-start-2 row-span-2 row-start-1 self-start", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center gap-2 px-4", className)} {...props} />;
}
