"use client"

import { useState, useMemo } from "react"
import {
  LayoutDashboard, FileStack, Clock, ArrowUpRight, User, Filter,
  Calendar, MessageSquare, Send, Shield, BookOpen, Home, Inbox,
  Search, ArrowLeft, XCircle,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CampusRequest, RequestStatus, DepartmentGroup } from "@/lib/data"
import { STATUS_LABELS, isLowerOfficialActionable, DEPARTMENT_GROUPS } from "@/lib/data"

type StatusFilter = "all" | RequestStatus

function getStatusBadge(status: RequestStatus) {
  const styles: Record<RequestStatus, string> = {
    submitted: "bg-warning/15 text-warning border-warning/30",
    escalated: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    solved: "bg-success/15 text-success border-success/30",
    rejected: "bg-destructive/15 text-destructive border-destructive/30",
  }
  return <Badge variant="outline" className={styles[status]}>{STATUS_LABELS[status]}</Badge>
}

function getDepartmentBadge(department: string) {
  const styles: Record<string, string> = {
    Academic: "bg-chart-1/10 text-chart-1 border-chart-1/25",
    Hostel: "bg-chart-2/10 text-chart-2 border-chart-2/25",
    Finance: "bg-chart-3/10 text-chart-3 border-chart-3/25",
    Examination: "bg-chart-4/10 text-chart-4 border-chart-4/25",
    Library: "bg-chart-5/10 text-chart-5 border-chart-5/25",
    General: "bg-muted/50 text-foreground border-border",
  }
  return <Badge variant="outline" className={styles[department] ?? "bg-muted text-muted-foreground"}>{department}</Badge>
}

function getDepartmentColor(department: string) {
  const colors: Record<string, string> = {
    Academic: "bg-chart-1/15 text-chart-1 border-chart-1/30",
    Hostel: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    Finance: "bg-chart-3/15 text-chart-3 border-chart-3/30",
    Examination: "bg-chart-4/15 text-chart-4 border-chart-4/30",
    Library: "bg-chart-5/15 text-chart-5 border-chart-5/30",
  }
  return colors[department] ?? "bg-muted text-muted-foreground"
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  })
}

const GROUP_ICONS: Record<DepartmentGroup, typeof LayoutDashboard> = {
  security: Shield, academics: BookOpen, hostel: Home, general: Inbox,
}
const GROUP_COLORS: Record<DepartmentGroup, { icon: string; bg: string }> = {
  security: { icon: "text-chart-3", bg: "bg-chart-3/15" },
  academics: { icon: "text-chart-1", bg: "bg-chart-1/15" },
  hostel: { icon: "text-chart-2", bg: "bg-chart-2/15" },
  general: { icon: "text-foreground", bg: "bg-muted" },
}

interface AdminDashboardProps {
  requests: CampusRequest[]
  onUpdateRequest: (updated: CampusRequest) => void
  departmentGroup: DepartmentGroup
}

export function AdminDashboard({ requests, onUpdateRequest, departmentGroup }: AdminDashboardProps) {
  const groupConfig = DEPARTMENT_GROUPS[departmentGroup]
  const GroupIcon = GROUP_ICONS[departmentGroup]
  const groupColor = GROUP_COLORS[departmentGroup]

  const groupRequests = useMemo(
    () => requests.filter((r) => groupConfig.departments.includes(r.department)),
    [requests, groupConfig.departments]
  )

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [exploringRequest, setExploringRequest] = useState<CampusRequest | null>(null)
  const [remarkText, setRemarkText] = useState("")
  const [sending, setSending] = useState(false)
  // Track which action is being taken in explore view
  const [pendingAction, setPendingAction] = useState<"solve" | "reject" | null>(null)

  const totalRequests = groupRequests.length
  const pendingCount = groupRequests.filter((r) => isLowerOfficialActionable(r.status)).length
  const escalatedCount = groupRequests.filter((r) => r.status === "escalated").length
  const solvedCount = groupRequests.filter((r) => r.status === "solved").length
  const rejectedCount = groupRequests.filter((r) => r.status === "rejected").length

  const filteredRequests = useMemo(() => {
    const filtered = statusFilter === "all"
      ? groupRequests
      : groupRequests.filter((r) => r.status === statusFilter)
    return [...filtered].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
  }, [groupRequests, statusFilter])

  const handleEscalate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const req = groupRequests.find((r) => r.id === id)
    if (!req) return
    onUpdateRequest({ ...req, status: "escalated", updatedAt: new Date().toISOString() })
  }

  const handleQuickReject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const req = groupRequests.find((r) => r.id === id)
    if (!req) return
    onUpdateRequest({ ...req, status: "rejected", updatedAt: new Date().toISOString() })
  }

  const handleExplore = (request: CampusRequest) => {
    setExploringRequest(request)
    setRemarkText("")
    setPendingAction(null)
  }

  const handleSendAction = async () => {
    if (!exploringRequest || !remarkText.trim() || !pendingAction) return
    setSending(true)
    onUpdateRequest({
      ...exploringRequest,
      status: pendingAction === "solve" ? "solved" : "rejected",
      adminRemarks: remarkText.trim(),
      updatedAt: new Date().toISOString(),
    })
    setExploringRequest(null)
    setRemarkText("")
    setPendingAction(null)
    setSending(false)
  }

  const stats = [
    { label: "Total", value: totalRequests, icon: FileStack, color: "text-primary", bg: "bg-primary/10", desc: "All requests" },
    { label: "Pending", value: pendingCount, icon: Clock, color: "text-warning", bg: "bg-warning/10", desc: "Awaiting action" },
    { label: "Escalated", value: escalatedCount, icon: ArrowUpRight, color: "text-chart-2", bg: "bg-chart-2/10", desc: "To authority" },
    { label: "Solved", value: solvedCount, icon: LayoutDashboard, color: "text-success", bg: "bg-success/10", desc: "Resolved" },
    { label: "Rejected", value: rejectedCount, icon: XCircle, color: "text-destructive", bg: "bg-destructive/10", desc: "Rejected" },
  ]

  // ── Explore View ──────────────────────────────────────────────
  if (exploringRequest) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => setExploringRequest(null)}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Request Queue
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${groupColor.bg}`}>
            <Search className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Review Request — {exploringRequest.requestId}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={getDepartmentColor(exploringRequest.department)}>
                {exploringRequest.department}
              </Badge>
              {getStatusBadge(exploringRequest.status)}
            </div>
          </div>
        </div>

        <Card className="border-border/60">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-6">
              {/* Student Info */}
              <div className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">{exploringRequest.studentName}</span>
                  <span className="text-xs font-mono text-muted-foreground">{exploringRequest.studentEmail}</span>
                </div>
                <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {formatDateTime(exploringRequest.createdAt)}
                </div>
              </div>

              {/* Full Issue Text */}
              <div>
                <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                  <MessageSquare className="h-3 w-3" />
                  Full Issue Statement
                </Label>
                <div className="rounded-lg border border-border/60 bg-background p-4">
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {exploringRequest.requestText}
                  </p>
                </div>
              </div>

              <Separator className="bg-border/40" />

              {/* Action section */}
              {isLowerOfficialActionable(exploringRequest.status) ? (
                <div className="flex flex-col gap-4">
                  {/* Action selector */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setPendingAction("solve")}
                      className={`flex-1 rounded-lg border p-3 text-sm font-medium transition-colors ${
                        pendingAction === "solve"
                          ? "border-success/60 bg-success/10 text-success"
                          : "border-border/60 text-muted-foreground hover:border-success/40 hover:text-success"
                      }`}
                    >
                      ✓ Mark as Solved
                    </button>
                    <button
                      onClick={() => setPendingAction("reject")}
                      className={`flex-1 rounded-lg border p-3 text-sm font-medium transition-colors ${
                        pendingAction === "reject"
                          ? "border-destructive/60 bg-destructive/10 text-destructive"
                          : "border-border/60 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                      }`}
                    >
                      ✕ Reject Request
                    </button>
                  </div>

                  {pendingAction && (
                    <>
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="admin-remarks" className="text-xs text-muted-foreground">
                          Remarks for student {pendingAction === "reject" ? "(reason for rejection)" : "(resolution details)"}
                        </Label>
                        <Textarea
                          id="admin-remarks"
                          placeholder={
                            pendingAction === "reject"
                              ? "Explain why this request is being rejected..."
                              : "Describe how the issue was resolved..."
                          }
                          value={remarkText}
                          onChange={(e) => setRemarkText(e.target.value)}
                          className="min-h-28 resize-none bg-background"
                          autoFocus
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button
                          onClick={handleSendAction}
                          disabled={!remarkText.trim() || sending}
                          className={pendingAction === "solve"
                            ? "bg-success text-success-foreground hover:bg-success/90 gap-2"
                            : "bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
                          }
                        >
                          <Send className="h-4 w-4" />
                          {pendingAction === "solve" ? "Send & Mark Solved" : "Send & Reject"}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div>
                  <Label className="text-xs text-muted-foreground mb-2">Remarks</Label>
                  <div className="rounded-lg border border-dashed border-border/60 bg-muted/30 p-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      {exploringRequest.status === "solved"
                        ? `Resolved. Remarks: "${exploringRequest.adminRemarks || exploringRequest.authorityRemarks || "N/A"}"`
                        : exploringRequest.status === "escalated"
                          ? "This request has been escalated to the higher authority."
                          : exploringRequest.status === "rejected"
                            ? `Rejected. Reason: "${exploringRequest.adminRemarks || "N/A"}"`
                            : "No action available."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Main Dashboard View ────────────────────────────────────────
  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${groupColor.bg}`}>
            <GroupIcon className={`h-5 w-5 ${groupColor.icon}`} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{groupConfig.label}</h1>
            <p className="text-sm text-muted-foreground">{groupConfig.description}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/60">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                  <span className="text-2xl font-semibold tracking-tight text-foreground">{stat.value}</span>
                  <span className="text-[10px] text-muted-foreground">{stat.desc}</span>
                </div>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Request Queue */}
      <Card className="border-border/60">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileStack className="h-4 w-4 text-muted-foreground" />
              Request Queue
              <Badge variant="secondary" className="text-xs ml-1">{filteredRequests.length}</Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val as StatusFilter)}>
                <SelectTrigger className="w-44 bg-background h-8 text-xs">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="submitted">Pending</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                  <SelectItem value="solved">Solved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/60">
                <TableHead className="text-muted-foreground">Student</TableHead>
                <TableHead className="text-muted-foreground">Summary</TableHead>
                <TableHead className="text-muted-foreground hidden md:table-cell">Dept</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No requests match the selected filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRequests.map((request) => {
                  const actionable = isLowerOfficialActionable(request.status)
                  return (
                    <TableRow key={request.id} className="border-border/40 hover:bg-secondary/40 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                            <User className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground">{request.studentName}</span>
                            <span className="text-xs font-mono text-muted-foreground">{request.studentEmail}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-foreground">{request.summary}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {getDepartmentBadge(request.department)}
                      </TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell className="text-right">
                        {actionable ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm" variant="outline"
                              className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                              onClick={() => handleExplore(request)}
                            >
                              <Search className="h-3 w-3" />
                              <span className="hidden lg:inline ml-1">Explore</span>
                            </Button>
                            <Button
                              size="sm" variant="outline"
                              className="h-7 text-xs border-warning/30 text-warning hover:bg-warning/10"
                              onClick={(e) => handleEscalate(request.id, e)}
                            >
                              <ArrowUpRight className="h-3 w-3" />
                              <span className="hidden lg:inline ml-1">Escalate</span>
                            </Button>
                            <Button
                              size="sm" variant="outline"
                              className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                              onClick={(e) => handleQuickReject(request.id, e)}
                            >
                              <XCircle className="h-3 w-3" />
                              <span className="hidden lg:inline ml-1">Reject</span>
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {request.status === "escalated" ? "Forwarded"
                              : request.status === "solved" ? "Resolved"
                              : request.status === "rejected" ? "Rejected"
                              : "Done"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
