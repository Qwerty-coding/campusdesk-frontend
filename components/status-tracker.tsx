"use client"

import { CheckCircle2, Circle, XCircle, ArrowUpRight, ShieldCheck, ShieldX } from "lucide-react"
import { cn } from "@/lib/utils"
import type { RequestStatus } from "@/lib/data"
import { STATUS_LABELS, DEPT_STATUS_FLOW, ESCALATION_STATUS_FLOW, isEscalatedPath } from "@/lib/data"

interface StatusTrackerProps {
  status: RequestStatus
  compact?: boolean
}

interface StepInfo {
  key: RequestStatus
  label: string
  state: "completed" | "current" | "upcoming" | "rejected" | "escalated" | "authority_rejected"
}

function getStepsForStatus(status: RequestStatus): StepInfo[] {
  const escalated = isEscalatedPath(status)
  const flow = escalated ? ESCALATION_STATUS_FLOW : DEPT_STATUS_FLOW

  // Index of the current status in its flow
  const currentIndex = flow.indexOf(status)

  // For rejected / authority_rejected, compute where they diverge
  const isRejected = status === "rejected"
  const isAuthorityRejected = status === "authority_rejected"

  return flow.map((step, index) => {
    const isLast = index === flow.length - 1

    // Handle department-level rejection (replaces last step of dept flow)
    if (isRejected) {
      if (index < 2) return { key: step, label: STATUS_LABELS[step], state: "completed" }
      if (index === 2) return { key: step, label: STATUS_LABELS[step], state: "completed" }
      // Replace the final step with "Rejected"
      if (isLast) return { key: "rejected", label: "Rejected", state: "rejected" }
    }

    // Handle authority-level rejection (replaces last step of escalation flow)
    if (isAuthorityRejected) {
      if (index < flow.indexOf("authority_review"))
        return { key: step, label: STATUS_LABELS[step], state: "completed" }
      if (step === "authority_review")
        return { key: step, label: STATUS_LABELS[step], state: "completed" }
      if (isLast)
        return { key: "authority_rejected", label: "Authority Rejected", state: "authority_rejected" }
    }

    // Normal flow
    if (currentIndex === -1) {
      // Status not directly in flow, show all as upcoming
      return { key: step, label: STATUS_LABELS[step], state: "upcoming" }
    }

    if (index < currentIndex) return { key: step, label: STATUS_LABELS[step], state: "completed" }
    if (index === currentIndex) {
      if (step === "escalated") return { key: step, label: STATUS_LABELS[step], state: "escalated" }
      return { key: step, label: STATUS_LABELS[step], state: "current" }
    }
    return { key: step, label: STATUS_LABELS[step], state: "upcoming" }
  })
}

function StepIcon({ state }: { state: StepInfo["state"] }) {
  switch (state) {
    case "completed":
      return <CheckCircle2 className="h-3.5 w-3.5" />
    case "current":
      return <Circle className="h-3 w-3 fill-current" />
    case "escalated":
      return <ArrowUpRight className="h-3.5 w-3.5" />
    case "rejected":
      return <XCircle className="h-3.5 w-3.5" />
    case "authority_rejected":
      return <ShieldX className="h-3.5 w-3.5" />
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
    case "escalated":
      return "bg-warning/20 text-warning ring-2 ring-warning/40"
    case "rejected":
      return "bg-destructive/20 text-destructive"
    case "authority_rejected":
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
    case "escalated":
      return "text-warning font-medium"
    case "rejected":
    case "authority_rejected":
      return "text-destructive font-medium"
    default:
      return "text-muted-foreground"
  }
}

function connectorClass(fromState: StepInfo["state"]) {
  if (fromState === "completed") return "bg-success"
  if (fromState === "escalated") return "bg-warning"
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
