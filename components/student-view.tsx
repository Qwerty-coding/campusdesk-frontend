"use client"

import { useState } from "react"
import {
  Send, FileText, Clock, GraduationCap, Bell, CheckCircle2,
  XCircle, X, Loader2, Sparkles, ArrowLeft, MessageSquare,
  User, Calendar, Building2, RefreshCw,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import type { CampusRequest, Notification } from "@/lib/data"
import { getStudentStatusLabel } from "@/lib/data"

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  })
}
function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  })
}

function getDepartmentColor(department: string) {
  const colors: Record<string, string> = {
    Academic: "bg-chart-1/15 text-chart-1 border-chart-1/30",
    Hostel: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    Finance: "bg-chart-3/15 text-chart-3 border-chart-3/30",
    Examination: "bg-chart-4/15 text-chart-4 border-chart-4/30",
    Library: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    "IT Services": "bg-chart-1/15 text-chart-1 border-chart-1/30",
    Security: "bg-chart-3/15 text-chart-3 border-chart-3/30",
    "Health Services": "bg-chart-2/15 text-chart-2 border-chart-2/30",
    Sports: "bg-chart-4/15 text-chart-4 border-chart-4/30",
    "Placement Cell": "bg-chart-5/15 text-chart-5 border-chart-5/30",
    Administration: "bg-muted/50 text-foreground border-border",
    General: "bg-muted/50 text-foreground border-border",
  }
  return colors[department] || "bg-muted text-muted-foreground"
}

function getSimpleStatusBadge(status: string) {
  const label = getStudentStatusLabel(status as CampusRequest["status"])
  switch (label) {
    case "Solved":
      return <Badge variant="outline" className="bg-success/15 text-success border-success/30">Solved</Badge>
    case "Rejected":
      return <Badge variant="outline" className="bg-destructive/15 text-destructive border-destructive/30">Rejected</Badge>
    default:
      return <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30">Pending</Badge>
  }
}

function deriveNotifications(requests: CampusRequest[]): Notification[] {
  const notifications: Notification[] = []
  for (const r of requests) {
    if (r.status === "solved") {
      notifications.push({
        id: `notif-${r.id}-solved`,
        requestId: r.id,
        message: `Your request "${r.summary}" has been resolved.${r.adminRemarks ? ` Remarks: ${r.adminRemarks}` : ""}${r.authorityRemarks ? ` Authority: ${r.authorityRemarks}` : ""}`,
        type: "solved",
        read: false,
        createdAt: r.updatedAt,
      })
    } else if (r.status === "rejected") {
      notifications.push({
        id: `notif-${r.id}-rejected`,
        requestId: r.id,
        message: `Your request "${r.summary}" was rejected.${r.adminRemarks ? ` Reason: ${r.adminRemarks}` : ""}${r.authorityRemarks ? ` Reason: ${r.authorityRemarks}` : ""} You can revise and resubmit it.`,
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
  onSubmitRequest: (text: string, department: string, summary: string) => Promise<void>
  onReviseRequest: (requestId: string, newText: string) => void
  userId: string
}

export function StudentView({ requests, onSubmitRequest, onReviseRequest, userId }: StudentViewProps) {
  const [requestText, setRequestText] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [classifyResult, setClassifyResult] = useState<{ department: string; summary: string } | null>(null)
  const [dismissedNotifs, setDismissedNotifs] = useState<Set<string>>(new Set())
  const [selectedRequest, setSelectedRequest] = useState<CampusRequest | null>(null)
  // Revise mode
  const [revisingRequest, setRevisingRequest] = useState<CampusRequest | null>(null)
  const [reviseText, setReviseText] = useState("")
  const [isRevising, setIsRevising] = useState(false)

  const myRequests = requests.filter((r) => r.userId === userId)
  const allNotifications = deriveNotifications(myRequests)
  const notifications = allNotifications.filter((n) => !dismissedNotifs.has(n.id))

  const handleSubmit = async () => {
    if (!requestText.trim()) return
    setIsSubmitting(true)
    setClassifyResult(null)
    try {
      let department = "General"
      let summary = requestText.length > 50 ? requestText.slice(0, 50) + "..." : requestText
      try {
        const res = await fetch("/api/classify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: requestText }),
        })
        if (res.ok) {
          const result = await res.json()
          department = result.department
          summary = result.summary
          setClassifyResult(result)
        }
      } catch { /* use fallback */ }
      await onSubmitRequest(requestText, department, summary)
      setRequestText("")
      setTimeout(() => setClassifyResult(null), 5000)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReviseSubmit = async () => {
    if (!revisingRequest || !reviseText.trim()) return
    setIsRevising(true)
    try {
      await onReviseRequest(revisingRequest.id, reviseText.trim())
      setRevisingRequest(null)
      setReviseText("")
      setSelectedRequest(null)
    } finally {
      setIsRevising(false)
    }
  }

  const dismissNotif = (id: string) => {
    setDismissedNotifs((prev) => new Set(prev).add(id))
  }

  // ── Revise View ──────────────────────────────────────────────
  if (revisingRequest) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => { setRevisingRequest(null); setReviseText("") }}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Cancel Revision
        </button>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/15">
            <RefreshCw className="h-5 w-5 text-warning" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Revise Request — {revisingRequest.requestId}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Update your request and resubmit. AI will re-classify it.
            </p>
          </div>
        </div>

        {/* Show rejection reason */}
        {(revisingRequest.adminRemarks || revisingRequest.authorityRemarks) && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-xs font-medium text-destructive mb-1">Rejection reason from official:</p>
            <p className="text-sm text-foreground">
              {revisingRequest.adminRemarks || revisingRequest.authorityRemarks}
            </p>
          </div>
        )}

        <Card className="border-border/60">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Original request</Label>
                <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                  <p className="text-sm text-muted-foreground">{revisingRequest.requestText}</p>
                </div>
              </div>
              <div>
                <Label htmlFor="revise-text" className="text-xs text-muted-foreground mb-2 block">
                  Revised request
                </Label>
                <Textarea
                  id="revise-text"
                  placeholder="Update your request with more details or corrections..."
                  value={reviseText}
                  onChange={(e) => setReviseText(e.target.value)}
                  className="min-h-32 resize-none bg-background"
                  autoFocus
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={handleReviseSubmit}
                  disabled={!reviseText.trim() || isRevising}
                  className="gap-2"
                >
                  {isRevising ? (
                    <><Loader2 className="h-4 w-4 animate-spin" />Resubmitting...</>
                  ) : (
                    <><Send className="h-4 w-4" />Resubmit Request</>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Detail View ────────────────────────────────────────────
  if (selectedRequest) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => setSelectedRequest(null)}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Request History
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {selectedRequest.requestId}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={getDepartmentColor(selectedRequest.department)}>
                {selectedRequest.department}
              </Badge>
              {getSimpleStatusBadge(selectedRequest.status)}
            </div>
          </div>
        </div>

        <Card className="border-border/60">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>Submitted {formatDateTime(selectedRequest.createdAt)}</span>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                  <MessageSquare className="h-3 w-3" />
                  Your Issue
                </Label>
                <div className="rounded-lg border border-border/60 bg-background p-4">
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {selectedRequest.requestText}
                  </p>
                </div>
              </div>

              <Separator className="bg-border/40" />

              <div>
                <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Building2 className="h-3 w-3" />
                  Official Remarks
                </Label>
                {selectedRequest.adminRemarks || selectedRequest.authorityRemarks ? (
                  <div className="flex flex-col gap-3">
                    {selectedRequest.adminRemarks && (
                      <div className="rounded-lg border border-border/60 bg-background p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs font-medium text-foreground/70">Department Official</span>
                        </div>
                        <p className="text-sm text-foreground leading-relaxed">{selectedRequest.adminRemarks}</p>
                      </div>
                    )}
                    {selectedRequest.authorityRemarks && (
                      <div className="rounded-lg border border-border/60 bg-background p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs font-medium text-foreground/70">Higher Authority</span>
                        </div>
                        <p className="text-sm text-foreground leading-relaxed">{selectedRequest.authorityRemarks}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-border/60 bg-muted/30 p-4 text-center">
                    <p className="text-sm text-muted-foreground">No remarks yet. Your request is being reviewed.</p>
                  </div>
                )}
              </div>

              {/* Revise button for rejected requests */}
              {selectedRequest.status === "rejected" && (
                <div className="flex justify-end pt-2">
                  <Button
                    variant="outline"
                    className="gap-2 border-warning/40 text-warning hover:bg-warning/10"
                    onClick={() => {
                      setRevisingRequest(selectedRequest)
                      setReviseText(selectedRequest.requestText)
                    }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Revise & Resubmit
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Main View ──────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Student Portal</h1>
            <p className="text-sm text-muted-foreground">Submit requests, track progress, and receive notifications.</p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
            <Badge variant="secondary" className="text-xs">{notifications.length}</Badge>
          </div>
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                notif.type === "solved"
                  ? "border-success/30 bg-success/5"
                  : "border-destructive/30 bg-destructive/5"
              }`}
            >
              <div className="mt-0.5">
                {notif.type === "solved"
                  ? <CheckCircle2 className="h-4 w-4 text-success" />
                  : <XCircle className="h-4 w-4 text-destructive" />
                }
              </div>
              <div className="flex-1">
                <p className="text-sm text-foreground leading-relaxed">{notif.message}</p>
                {notif.type === "rejected" && (
                  <button
                    onClick={() => {
                      const req = myRequests.find((r) => r.id === notif.requestId)
                      if (req) { setRevisingRequest(req); setReviseText(req.requestText) }
                    }}
                    className="mt-2 text-xs text-warning underline underline-offset-2 hover:no-underline"
                  >
                    Revise & Resubmit →
                  </button>
                )}
              </div>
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
            Describe your issue in plain text. AI will automatically classify it and route it to the correct department.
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
            {classifyResult && (
              <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <p className="text-xs text-foreground">
                  <span className="font-medium">AI routed to:</span>{" "}
                  <Badge variant="outline" className={getDepartmentColor(classifyResult.department)}>
                    {classifyResult.department}
                  </Badge>
                  {" "}— {classifyResult.summary}
                </p>
              </div>
            )}
            <div className="flex justify-end">
              <Button onClick={handleSubmit} disabled={!requestText.trim() || isSubmitting}>
                {isSubmitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Classifying & Submitting...</>
                ) : (
                  <><Send className="h-4 w-4 mr-2" />Submit Request</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Request History */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">Request History</h2>
          <Badge variant="secondary" className="text-xs">{myRequests.length}</Badge>
        </div>
        <div className="flex flex-col gap-3">
          {myRequests.length === 0 ? (
            <Card className="border-border/60">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-muted-foreground">No requests yet. Submit your first request above.</p>
              </CardContent>
            </Card>
          ) : (
            myRequests.map((request) => (
              <Card
                key={request.id}
                className="border-border/60 hover:border-border cursor-pointer transition-colors"
                onClick={() => setSelectedRequest(request)}
              >
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="font-mono text-xs text-muted-foreground">{request.requestId}</span>
                        <Badge variant="outline" className={getDepartmentColor(request.department)}>
                          {request.department}
                        </Badge>
                        {request.status === "rejected" && (
                          <Badge variant="outline" className="text-[10px] border-warning/40 text-warning bg-warning/5 cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation()
                              setRevisingRequest(request)
                              setReviseText(request.requestText)
                            }}
                          >
                            <RefreshCw className="h-2.5 w-2.5 mr-1" />
                            Revise
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-foreground leading-relaxed line-clamp-2 mb-2">{request.summary}</p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{formatDate(request.createdAt)}</span>
                      </div>
                    </div>
                    <div className="shrink-0">{getSimpleStatusBadge(request.status)}</div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
