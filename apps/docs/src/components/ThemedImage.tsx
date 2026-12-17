import Image from "next/image";
import { cn } from "../lib/cn";

interface ThemedImageProps {
  alt: string;
  className?: string;
  darkSrc: string;
  height: number;
  lightSrc: string;
  width: number;
}

export function ThemedImage({ lightSrc, darkSrc, alt, width, height, className }: ThemedImageProps) {
  return (
    <>
      <Image
        alt={alt}
        className={cn("block border-0 bg-transparent dark:hidden", className)}
        height={height}
        src={lightSrc}
        width={width}
      />
      <Image
        alt={alt}
        className={cn("hidden border-0 bg-transparent dark:block", className)}
        height={height}
        src={darkSrc}
        width={width}
      />
    </>
  );
}
