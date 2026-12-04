"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { ArrowRightIcon } from "@/registry/thrum/icons/arrow-right";
import { ArrowUpRightIcon } from "@/registry/thrum/icons/arrow-up-right";

export type LinkVariant = "inline" | "subtle" | "standalone";

export type LinkProps = ComponentProps<"a"> & {
  /** `inline` is underlined, for a link inside a sentence. `subtle` is underlined on hover, for navigation lists. `standalone` ends in an arrow, for a link on a line of its own. */
  variant?: LinkVariant;
  /** The link leaves the site: it opens a new tab, shows an arrow pointing out, and tells screen readers so. */
  external?: boolean;
};

const BASE =
  "rounded-sm text-foreground decoration-1 underline-offset-4 " +
  "transition-[color,text-decoration-color] duration-150 ease-out motion-reduce:transition-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const VARIANT: Record<LinkVariant, string> = {
  inline: "underline hover:decoration-2",
  subtle: "text-muted-foreground no-underline hover:text-foreground hover:underline",
  standalone: "group/link font-medium no-underline hover:underline",
};

/** The classes of a link, for a routing component that renders its own anchor. */
export function linkClass({ variant = "inline" }: { variant?: LinkVariant } = {}): string {
  return cn(BASE, VARIANT[variant]);
}

// Both arrows are cut to their view box, so no blank band separates them from the last word.
const GLYPH = "ms-[0.25em] inline-block size-[0.75em] align-[-0.05em]";

/**
 * A native `<a>`. It sets no font size or weight of its own (`standalone` is medium), so it follows the text it sits in.
 * Use it for navigation. For an action that changes something, use a button.
 */
export function Link({ variant = "inline", external = false, className, children, ...props }: LinkProps) {
  const arrow = external || variant === "standalone";
  return (
    <a data-slot="link" className={cn(linkClass({ variant }), className)} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} {...props}>
      {children}
      {arrow && (
        // Glued to the last word by a word joiner, so the arrow never starts a line on its own. Hidden, so the joiner stays out of the link's name.
        <span aria-hidden="true" className="whitespace-nowrap">
          &#8288;
          {external ? (
            <ArrowUpRightIcon size="0.75em" viewBox="4.5 4.5 15 15" className={GLYPH} />
          ) : (
            <ArrowRightIcon
              size="0.75em"
              viewBox="3 3 18 18"
              className={cn(GLYPH, "transition-[translate] duration-150 ease-out group-hover/link:translate-x-0.5 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/link:-translate-x-0.5")}
            />
          )}
        </span>
      )}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}
