"use client"

import { useState } from "react"
import {
  Send,
  FileText,
  Clock,
  GraduationCap,
  Bell,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { StatusTracker } from "@/components/status-tracker"
import type { CampusRequest, Notification } from "@/lib/data"
import { STATUS_LABELS } from "@/lib/data"

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getDepartmentColor(department: string) {
  switch (department) {
    case "Academic":
      return "bg-chart-1/15 text-chart-1 border-chart-1/30"
    case "Hostel":
      return "bg-chart-2/15 text-chart-2 border-chart-2/30"
    case "Finance":
      return "bg-chart-3/15 text-chart-3 border-chart-3/30"
    case "Examination":
      return "bg-chart-4/15 text-chart-4 border-chart-4/30"
    case "Library":
      return "bg-chart-5/15 text-chart-5 border-chart-5/30"
    default:
      return "bg-muted text-muted-foreground"
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "approved":
    case "final_approved":
      return "bg-success/15 text-success border-success/30"
    case "rejected":
    case "authority_rejected":
      return "bg-destructive/15 text-destructive border-destructive/30"
    case "escalated":
    case "authority_review":
      return "bg-warning/15 text-warning border-warning/30"
    case "in_review":
      return "bg-chart-2/15 text-chart-2 border-chart-2/30"
    default:
      return "bg-muted/50 text-foreground border-border"
  }
}

// Compute notifications from request statuses
function deriveNotifications(requests: CampusRequest[]): Notification[] {
  const notifications: Notification[] = []
  for (const r of requests) {
    if (r.status === "approved") {
      notifications.push({
        id: `notif-${r.id}-approved`,
        requestId: r.id,
        message: `Your request "${r.summary}" has been approved by the department.`,
        type: "approved",
        read: false,
        createdAt: r.updatedAt,
      })
    } else if (r.status === "final_approved") {
      notifications.push({
        id: `notif-${r.id}-final`,
        requestId: r.id,
        message: `Your request "${r.summary}" has received final approval from higher authority.`,
        type: "approved",
        read: false,
        createdAt: r.updatedAt,
      })
    } else if (r.status === "rejected") {
      notifications.push({
        id: `notif-${r.id}-rejected`,
        requestId: r.id,
        message: `Your request "${r.summary}" was rejected. ${r.adminRemarks ? `Reason: ${r.adminRemarks}` : "You may revise and resubmit."}`,
        type: "rejected",
        read: false,
        createdAt: r.updatedAt,
      })
    } else if (r.status === "authority_rejected") {
      notifications.push({
        id: `notif-${r.id}-auth-rejected`,
        requestId: r.id,
        message: `Your request "${r.summary}" was rejected by higher authority. ${r.authorityRemarks ? `Reason: ${r.authorityRemarks}` : "You may revise and resubmit."}`,
        type: "rejected",
        read: false,
        createdAt: r.updatedAt,
      })
    }
  }
  return notifications.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

interface StudentViewProps {
  requests: CampusRequest[]
  onSubmitRequest: (text: string) => void
  onReviseRequest: (requestId: string, newText: string) => void
}

export function StudentView({ requests, onSubmitRequest, onReviseRequest }: StudentViewProps) {
  const [requestText, setRequestText] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [revisingId, setRevisingId] = useState<string | null>(null)
  const [reviseText, setReviseText] = useState("")
  const [dismissedNotifs, setDismissedNotifs] = useState<Set<string>>(new Set())

  const myRequests = requests.filter((r) => r.studentId === "CS2024001")
  const allNotifications = deriveNotifications(myRequests)
  const notifications = allNotifications.filter((n) => !dismissedNotifs.has(n.id))

  const handleSubmit = () => {
    if (!requestText.trim()) return
    setIsSubmitting(true)
    setTimeout(() => {
      onSubmitRequest(requestText)
      setRequestText("")
      setIsSubmitting(false)
    }, 600)
  }

  const handleRevise = (requestId: string) => {
    if (!reviseText.trim()) return
    onReviseRequest(requestId, reviseText)
    setRevisingId(null)
    setReviseText("")
  }

  const startRevise = (request: CampusRequest) => {
    setRevisingId(request.id)
    setReviseText(request.requestText)
  }

  const dismissNotif = (id: string) => {
    setDismissedNotifs((prev) => new Set(prev).add(id))
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Student Portal</h1>
            <p className="text-sm text-muted-foreground">
              Submit requests, track progress, and receive notifications.
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
            <Badge variant="secondary" className="text-xs">
              {notifications.length}
            </Badge>
          </div>
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                notif.type === "approved"
                  ? "border-success/30 bg-success/5"
                  : notif.type === "rejected"
                    ? "border-destructive/30 bg-destructive/5"
                    : "border-border/60 bg-card"
              }`}
            >
              <div className="mt-0.5">
                {notif.type === "approved" ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive" />
                )}
              </div>
              <p className="flex-1 text-sm text-foreground leading-relaxed">
                {notif.message}
              </p>
              <button
                onClick={() => dismissNotif(notif.id)}
                className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Submit Form */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base">Submit a Request</CardTitle>
          <CardDescription>
            Describe your request in plain text. The system will automatically route it to the correct department.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <Textarea
              placeholder="e.g., I need a bonafide certificate for a bank loan application..."
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              className="min-h-28 resize-none bg-background"
            />
            <div className="flex justify-end">
              <Button
                onClick={handleSubmit}
                disabled={!requestText.trim() || isSubmitting}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* My Requests */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">My Requests</h2>
          <Badge variant="secondary" className="text-xs">
            {myRequests.length}
          </Badge>
        </div>

        <div className="flex flex-col gap-3">
          {myRequests.length === 0 ? (
            <Card className="border-border/60">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-muted-foreground">No requests yet. Submit your first request above.</p>
              </CardContent>
            </Card>
          ) : (
            myRequests.map((request) => {
              const canRevise =
                request.status === "rejected" || request.status === "authority_rejected"
              const isRevising = revisingId === request.id

              return (
                <Card
                  key={request.id}
                  className="border-border/60 hover:border-border transition-colors"
                >
                  <CardContent className="pt-6">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              {request.id}
                            </span>
                            <Badge
                              variant="outline"
                              className={getDepartmentColor(request.department)}
                            >
                              {request.department}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={getStatusColor(request.status)}
                            >
                              {STATUS_LABELS[request.status]}
                            </Badge>
                          </div>
                          <p className="text-sm text-foreground leading-relaxed mb-2">
                            {request.requestText}
                          </p>
                          {/* Show admin remarks if present */}
                          {request.adminRemarks && (
                            <p className="text-xs text-muted-foreground mb-1">
                              <span className="font-medium text-foreground/70">Admin:</span>{" "}
                              {request.adminRemarks}
                            </p>
                          )}
                          {request.authorityRemarks && (
                            <p className="text-xs text-muted-foreground mb-1">
                              <span className="font-medium text-foreground/70">Authority:</span>{" "}
                              {request.authorityRemarks}
                            </p>
                          )}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                            <Clock className="h-3 w-3" />
                            <span>Submitted {formatDate(request.createdAt)}</span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          <StatusTracker status={request.status} />
                        </div>
                      </div>

                      {/* Revise and Resubmit section */}
                      {canRevise && !isRevising && (
                        <div className="flex items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                          <XCircle className="h-4 w-4 text-destructive shrink-0" />
                          <p className="flex-1 text-xs text-muted-foreground">
                            This request was rejected. You can revise and resubmit it.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => startRevise(request)}
                          >
                            <RefreshCw className="h-3 w-3" />
                            Revise
                          </Button>
                        </div>
                      )}

                      {isRevising && (
                        <div className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                          <p className="text-xs font-medium text-foreground">
                            Revise and Resubmit
                          </p>
                          <Textarea
                            value={reviseText}
                            onChange={(e) => setReviseText(e.target.value)}
                            className="min-h-20 resize-none bg-background text-sm"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs"
                              onClick={() => {
                                setRevisingId(null)
                                setReviseText("")
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              className="h-7 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
                              disabled={!reviseText.trim()}
                              onClick={() => handleRevise(request.id)}
                            >
                              <Send className="h-3 w-3" />
                              Resubmit
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
