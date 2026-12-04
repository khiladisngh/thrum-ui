"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { BUTTON_SURFACE, Button, type ButtonVariant } from "@/registry/thrum/ui/button";

export type IconButtonVariant = Exclude<ButtonVariant, "link">;
export type IconButtonSize = "sm" | "md" | "lg";

export type IconButtonProps = Omit<ComponentProps<"button">, "aria-label"> & {
  /** What the button does, in words. It has no text, so this is its name. Example: "Refresh data". */
  "aria-label": string;
  /** The button variant. `ghost` suits a toolbar, `outline` a button that stands alone. */
  variant?: IconButtonVariant;
  /** `sm` is a 28 pixel square, `md` 32, `lg` 40. The icon is 16 pixels, 20 in `lg`. */
  size?: IconButtonSize;
  /** A circle instead of a rounded square. It follows the theme's radius: square corners stay square. */
  round?: boolean;
  /** Shows a spinner in place of the icon and ignores presses. The button keeps its name and the focus. */
  loading?: boolean;
};

const SIZE: Record<IconButtonSize, string> = {
  sm: "size-7 [&_svg]:size-4",
  md: "size-8 [&_svg]:size-4",
  lg: "size-10 [&_svg]:size-5",
};

/**
 * A square button that holds one icon. It is the button with fixed sides and a required `aria-label`,
 * so it cannot ship without a name. Pass the icon as its child: an inline SVG that draws with `currentColor`.
 */
export function IconButton({ variant = "ghost", size = "md", round = false, className, ...props }: IconButtonProps) {
  return (
    <Button
      data-slot="icon-button"
      data-surface={BUTTON_SURFACE[variant]}
      variant={variant}
      size="icon"
      className={cn(SIZE[size], round && "rounded-[calc(var(--radius)*9999)]", className)}
      {...props}
    />
  );
}
