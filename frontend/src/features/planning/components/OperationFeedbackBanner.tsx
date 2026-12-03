import { X } from "lucide-react";

import type { OperationFeedback } from "../types/planningPage";

interface OperationFeedbackBannerProps {
  feedback: OperationFeedback;
  onDismiss: () => void;
}

const feedbackStyles: Record<OperationFeedback["type"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  error: "border-red-200 bg-red-50 text-red-800",
};

export function OperationFeedbackBanner({
  feedback,
  onDismiss,
}: OperationFeedbackBannerProps) {
  return (
    <div
      role={feedback.type === "success" ? "status" : "alert"}
      className={`flex items-center justify-between gap-4 rounded-lg border p-4 text-sm ${feedbackStyles[feedback.type]}`}
    >
      <p>{feedback.message}</p>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-md p-1 transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
