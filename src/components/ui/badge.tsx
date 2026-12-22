import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="badge" className={cn(className)} {...props} />;
}

export function FilterPill({
  className,
  label,
  ariaLabel,
  icon,
  onClear,
}: {
  className?: string;
  label: string;
  ariaLabel: string;
  icon?: ReactNode;
  onClear: () => void;
}) {
  return (
    <Button
      variant="unstyled"
      size="none"
      className={cn("filter-pill", className)}
      onClick={onClear}
      aria-label={ariaLabel}
    >
      {icon}
      <span className="filter-pill-text">{label}</span>
      <X size={14} aria-hidden="true" />
    </Button>
  );
}
