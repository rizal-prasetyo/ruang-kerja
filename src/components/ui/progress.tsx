"use client";

import type { ComponentProps } from "react";
import { Progress as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

export function Progress({ value = 0, className, ...props }: ComponentProps<typeof Primitive.Root> & { value?: number }) {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return (
    <Primitive.Root data-slot="progress" value={clamped} max={100} className={cn("progress-track", className)} {...props}>
      <Primitive.Indicator
        className="progress-indicator"
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </Primitive.Root>
  );
}
