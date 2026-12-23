"use client";

import { Lock } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { FeatureProgress } from "@/lib/work";

export function FeatureProgressMeter({
  progress,
  compact = false,
}: {
  progress: FeatureProgress;
  compact?: boolean;
}) {
  const summary = progress.activeTotal === 0
    ? `Semua batal (${progress.total})`
    : `${progress.done}/${progress.activeTotal} fitur · ${progress.percent}%`;

  return (
    <div className={`feature-meter${compact ? " is-compact" : ""}`}>
      <div className="feature-meter-row">
        <span className="feature-meter-label">
          <Lock size={11} aria-hidden="true" />
          <span>{summary}</span>
        </span>
        {progress.canceled > 0 && progress.activeTotal > 0 && (
          <span className="feature-meter-canceled">{progress.canceled} batal</span>
        )}
      </div>
      <Progress
        value={progress.percent}
        className="feature-meter-bar"
        aria-label={`Progres fitur ${progress.percent}%`}
      />
    </div>
  );
}
