"use client";

import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type AspectRatioProps = ComponentProps<"div"> & {
  /** Width divided by height: a number (`16 / 9`, `1.5`) or a CSS ratio string (`"16/9"`, `"4 / 3"`). */
  ratio?: number | string;
};

/**
 * A box that keeps one shape at any width: a video, a map, a cover image. It is the CSS `aspect-ratio` property, so it
 * needs no script and holds its height before the media loads. An image, video, iframe, canvas, svg or picture placed
 * directly inside fills the box; give an image `object-cover` to crop it rather than stretch it.
 */
export function AspectRatio({ ratio = 16 / 9, className, style, ...props }: AspectRatioProps) {
  return (
    <div
      data-slot="aspect-ratio"
      // overflow-hidden also turns off the automatic minimum height, so tall content cannot stretch the box.
      className={cn(
        "relative w-full overflow-hidden [&>canvas]:size-full [&>iframe]:size-full [&>img]:size-full [&>picture]:size-full [&>svg]:size-full [&>video]:size-full",
        className,
      )}
      style={{ aspectRatio: String(ratio), ...style }}
      {...props}
    />
  );
}
