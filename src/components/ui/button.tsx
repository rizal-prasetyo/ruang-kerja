import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("disabled:pointer-events-none", {
  variants: {
    variant: {
      default: "button button-primary inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
      outline: "button button-outline inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
      ghost: "button button-ghost inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
      destructive: "button button-danger inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
      unstyled: "",
    },
    size: {
      default: "h-10 px-4",
      sm: "h-9 px-3",
      icon: "size-10",
      none: "",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export function Button({ className, variant, size, type = "button", ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button data-slot="button" type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
