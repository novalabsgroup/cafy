"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import { Coffee } from "@phosphor-icons/react";
import { mediaUrl } from "@/lib/media";
import { cn } from "./cn";

// Unsplash serves resized images itself; asking it directly avoids pulling
// multi-megabyte originals through the Next.js optimizer.
function unsplashLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 75));
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  return url.toString();
}

type SmartImageProps = Omit<ImageProps, "src" | "alt" | "loader"> & {
  src: string | null | undefined;
  alt: string;
  /** Classes for the placeholder shown when there is no image. */
  fallbackClassName?: string;
};

/** next/image for storage paths or https URLs, with a tasteful empty state. */
export function SmartImage({ src, alt, className, fallbackClassName, ...props }: SmartImageProps) {
  const url = mediaUrl(src);

  if (!url) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center bg-surface-2 text-ink-2/60",
          props.fill && "absolute inset-0",
          fallbackClassName,
        )}
      >
        <Coffee aria-hidden weight="duotone" className="size-1/4 max-h-16 max-w-16" />
      </span>
    );
  }

  const isUnsplash = url.startsWith("https://images.unsplash.com/");
  return (
    <Image
      src={url}
      alt={alt}
      loader={isUnsplash ? unsplashLoader : undefined}
      className={cn("object-cover", className)}
      {...props}
    />
  );
}
