import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StatusBanner({
  kind,
  message,
  onRetry,
}: {
  kind: "offline" | "error" | "alert";
  message: string;
  onRetry?: () => void;
}) {
  const isAlert = kind === "alert";
  return (
    <div className="status-banner" role={isAlert ? "alert" : "status"}>
      {kind === "offline" ? <WifiOff size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
      <span>{message}</span>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function ListSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div className="list-loading" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton-row" key={i}><i /><i /><i /></div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <div className="empty-visual" aria-hidden="true">
        <span className="empty-tile tile-back" />
        <span className="empty-tile tile-front">{icon}</span>
        <span className="empty-spark" />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" variant="outline" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ToastRegion({ notice }: { notice: string }) {
  return (
    <div className="toast-area" role="status" aria-live="polite">
      {notice && (
        <div className="toast">
          <CircleCheck size={19} aria-hidden="true" />
          {notice}
        </div>
      )}
    </div>
  );
}
