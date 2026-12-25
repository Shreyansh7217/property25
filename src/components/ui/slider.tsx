"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils/cn";

interface SliderProps extends Omit<React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>, "orientation"> {
  thumbLabels: readonly [string] | readonly [string, string];
  thumbValueTexts?: readonly [string] | readonly [string, string];
}

export const Slider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, SliderProps>(
  ({ className, thumbLabels, thumbValueTexts, min = 0, max = 100, defaultValue, ...props }, ref) => (
    <SliderPrimitive.Root
      {...props}
      ref={ref}
      min={min}
      max={max}
      defaultValue={defaultValue ?? (thumbLabels.length === 2 ? [min, max] : [min])}
      className={cn("relative flex min-h-10 touch-none select-none items-center data-[disabled]:opacity-60", className)}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow rounded-full bg-border/80">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      {thumbLabels.map((label, idx) => (
        <SliderPrimitive.Thumb
          key={label}
          aria-label={label}
          aria-valuetext={thumbValueTexts?.[idx]}
          className="block size-5 cursor-grab rounded-full border-2 border-primary bg-surface shadow-subtle transition-transform duration-fast hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:cursor-grabbing disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:hover:scale-100"
        />
      ))}
    </SliderPrimitive.Root>
  )
);
Slider.displayName = "Slider";
