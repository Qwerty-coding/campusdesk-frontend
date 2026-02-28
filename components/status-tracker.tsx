"use client"

import { CheckCircle2, Circle, XCircle, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { RequestStatus } from "@/lib/data"
import { STATUS_LABELS } from "@/lib/data"

interface StatusTrackerProps {
  status: RequestStatus
  compact?: boolean
}

interface StepInfo {
  key: RequestStatus
  label: string
  state: "completed" | "current" | "upcoming" | "rejected"
}

const FLOW: RequestStatus[] = ["submitted", "escalated", "solved"]

function getStepsForStatus(status: RequestStatus): StepInfo[] {
  if (status === "rejected") {
    return [
      { key: "submitted", label: STATUS_LABELS.submitted, state: "completed" },
      { key: "rejected", label: STATUS_LABELS.rejected, state: "rejected" },
    ]
  }

  const currentIndex = FLOW.indexOf(status)
  return FLOW.map((step, index) => {
    if (currentIndex === -1)
      return { key: step, label: STATUS_LABELS[step], state: "upcoming" as const }
    if (index < currentIndex)
      return { key: step, label: STATUS_LABELS[step], state: "completed" as const }
    if (index === currentIndex)
      return { key: step, label: STATUS_LABELS[step], state: "current" as const }
    return { key: step, label: STATUS_LABELS[step], state: "upcoming" as const }
  })
}

function StepIcon({ state }: { state: StepInfo["state"] }) {
  switch (state) {
    case "completed":
      return <CheckCircle2 className="h-3.5 w-3.5" />
    case "current":
      return <Circle className="h-3 w-3 fill-current" />
    case "rejected":
      return <XCircle className="h-3.5 w-3.5" />
    default:
      return <Circle className="h-3 w-3" />
  }
}

function stepCircleClass(state: StepInfo["state"]) {
  switch (state) {
    case "completed":
      return "bg-success/20 text-success"
    case "current":
      return "bg-primary/20 text-primary ring-2 ring-primary/40"
    case "rejected":
      return "bg-destructive/20 text-destructive"
    default:
      return "bg-muted text-muted-foreground"
  }
}

function stepLabelClass(state: StepInfo["state"]) {
  switch (state) {
    case "completed":
    case "current":
      return "text-foreground font-medium"
    case "rejected":
      return "text-destructive font-medium"
    default:
      return "text-muted-foreground"
  }
}

function connectorClass(fromState: StepInfo["state"]) {
  if (fromState === "completed") return "bg-success"
  return "bg-border"
}

export function StatusTracker({ status, compact = false }: StatusTrackerProps) {
  const steps = getStepsForStatus(status)

  return (
    <div className="flex items-center gap-1">
      {steps.map((step, index) => (
        <div key={`${step.key}-${index}`} className="flex items-center gap-1">
          <div className="flex flex-col items-center gap-1">
            <div
              className={cn(
                "flex items-center justify-center rounded-full transition-colors",
                compact ? "h-5 w-5" : "h-6 w-6",
                stepCircleClass(step.state)
              )}
            >
              <StepIcon state={step.state} />
            </div>
            {!compact && (
              <span
                className={cn(
                  "text-[10px] leading-tight max-w-16 text-center",
                  stepLabelClass(step.state)
                )}
              >
                {step.label}
              </span>
            )}
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "h-px w-6",
                compact ? "mb-0" : "mb-5",
                connectorClass(step.state)
              )}
            />
          )}
        </div>
      ))}
    </div>
  )
}
