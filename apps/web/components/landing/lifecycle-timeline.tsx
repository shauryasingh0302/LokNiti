import { Check } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

export interface LifecycleStep {
  label: string;
  state: "done" | "active" | "pending";
}

/**
 * The accountability rail: Reported → AI Verified → Authority Identified →
 * Response → Resolved. Horizontal from `sm` up, vertical below it so the five
 * labels never squeeze into unreadable columns on a phone.
 *
 * `fill` is the fraction of the rail (0–1) drawn in the accent colour; the
 * draw-in animation is triggered by the enclosing <Reveal>.
 */
export function LifecycleTimeline({
  steps,
  fill = 0.75,
  className,
}: {
  steps: LifecycleStep[];
  fill?: number;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      {/* Mobile rail */}
      <div className="absolute bottom-4 left-[11px] top-4 w-px bg-border sm:hidden" aria-hidden="true" />
      {/* Desktop rail — inset so it starts and ends under the outer dots */}
      <div className="absolute left-[10%] right-[10%] top-[11px] hidden h-px bg-border sm:block" aria-hidden="true">
        <div
          className="lk-track-fill h-px bg-primary"
          style={{ width: `${Math.round(fill * 100)}%` }}
        />
      </div>

      <ol className="relative grid gap-4 sm:grid-cols-5 sm:gap-2">
        {steps.map((step) => (
          <li
            key={step.label}
            className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center"
          >
            <span
              className={cn(
                "flex size-[23px] shrink-0 items-center justify-center rounded-full border-2 bg-background",
                step.state === "done" && "border-primary bg-primary text-primary-foreground",
                step.state === "active" && "border-primary",
                step.state === "pending" && "border-border",
              )}
              aria-hidden="true"
            >
              {step.state === "done" ? (
                <Check className="size-3" strokeWidth={3} />
              ) : (
                <span
                  className={cn(
                    "size-2 rounded-full",
                    step.state === "active" ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </span>
            <span
              className={cn(
                "text-xs font-medium leading-tight",
                step.state === "pending" ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
