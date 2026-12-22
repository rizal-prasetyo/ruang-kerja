"use client";

import type { ComponentProps } from "react";
import { Checkbox as Primitive } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root data-slot="checkbox" className={cn("ui-checkbox", className)} {...props}>
      <Primitive.Indicator className="ui-checkbox-indicator">
        <Check size={13} strokeWidth={2.8} aria-hidden="true" />
      </Primitive.Indicator>
    </Primitive.Root>
  );
}
