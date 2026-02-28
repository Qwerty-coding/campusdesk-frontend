"use client"

import { useState, useMemo } from "react"
import {
  ShieldCheck,
  FileStack,
  Clock,
  XCircle,
  User,
  Filter,
  Calendar,
  MessageSquare,
  Send,
  Flag,
  Search,
  ArrowLeft,
  Inbox,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CampusRequest, RequestStatus, DepartmentGroup } from "@/lib/data"
import { STATUS_LABELS, isHigherOfficialActionable, DEPARTMENT_GROUPS } from "@/lib/data"

type AuthorityFilter = "all" | "escalated" | "solved" | "rejected"

function getStatusBadge(status: RequestStatus) {
  const styles: Record<RequestStatus, string> = {
    submitted: "bg-warning/15 text-warning border-warning/30",
    escalated: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    solved: "bg-success/15 text-success border-success/30",
    rejected: "bg-destructive/15 text-destructive border-destructive/30",
  }

  return (
    <Badge variant="outline" className={styles[status]}>
      {STATUS_LABELS[status]}
    </Badge>
  )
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

  return (
    <Badge variant="outline" className={styles[department] ?? "bg-muted text-muted-foreground"}>
      {department}
    </Badge>
  )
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

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

interface AuthorityDashboardProps {
  requests: CampusRequest[]
  onUpdateRequest: (updated: CampusRequest) => void
  departmentGroup: DepartmentGroup
}

export function AuthorityDashboard({ requests, onUpdateRequest, departmentGroup }: AuthorityDashboardProps) {
  const groupConfig = DEPARTMENT_GROUPS[departmentGroup]
  const [statusFilter, setStatusFilter] = useState<AuthorityFilter>("all")
  const [exploringRequest, setExploringRequest] = useState<CampusRequest | null>(null)
  const [remarkText, setRemarkText] = useState("")
  const [sending, setSending] = useState(false)

  // Only show escalated / solved / rejected requests in this department group
  const authorityRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          groupConfig.departments.includes(r.department) &&
          (r.status === "escalated" || r.status === "solved" || r.status === "rejected")
      ),
    [requests, groupConfig.departments]
  )

  const pendingCount = authorityRequests.filter((r) => isHigherOfficialActionable(r.status)).length
  const completedCount = authorityRequests.filter(
    (r) => r.status === "solved" || r.status === "rejected"
  ).length

  const filteredRequests = useMemo(() => {
    const filtered =
      statusFilter === "all"
        ? authorityRequests
        : authorityRequests.filter((r) => r.status === statusFilter)

    return [...filtered].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
  }, [authorityRequests, statusFilter])

  const handleReject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const req = requests.find((r) => r.id === id)
    if (!req) return
    onUpdateRequest({
      ...req,
      status: "rejected",
      updatedAt: new Date().toISOString(),
    })
  }

  const handleExplore = (request: CampusRequest) => {
    setExploringRequest(request)
    setRemarkText("")
  }

  const handleSendRemarks = async () => {
    if (!exploringRequest || !remarkText.trim()) return
    setSending(true)
    const updated = {
      ...exploringRequest,
      status: "solved" as const,
      authorityRemarks: remarkText.trim(),
      updatedAt: new Date().toISOString(),
    }
    onUpdateRequest(updated)
    setExploringRequest(null)
    setRemarkText("")
    setSending(false)
  }

  const stats = [
    {
      label: "Forwarded Requests",
      value: authorityRequests.length,
      icon: FileStack,
      description: "Total escalated",
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Pending Review",
      value: pendingCount,
      icon: Clock,
      description: "Awaiting decision",
      color: "text-warning",
      bg: "bg-warning/10",
    },
    {
      label: "Completed",
      value: completedCount,
      icon: Flag,
      description: "Decisions made",
      color: "text-success",
      bg: "bg-success/10",
    },
  ]

  // ── Explore View (full statement + remark box) ──────────────────
  if (exploringRequest) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => setExploringRequest(null)}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Escalated Requests
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <Search className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Authority Review &mdash; {exploringRequest.requestId}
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
                  <span className="text-sm font-medium text-foreground">
                    {exploringRequest.studentName}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">
                    {exploringRequest.studentEmail}
                  </span>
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

              {/* Remark Box */}
              {isHigherOfficialActionable(exploringRequest.status) ? (
                <div className="flex flex-col gap-3">
                  <Label htmlFor="authority-remarks" className="text-xs text-muted-foreground">
                    Your Remarks
                  </Label>
                  <Textarea
                    id="authority-remarks"
                    placeholder="Type your remarks. This will be sent back to the student and marks the issue as solved..."
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    className="min-h-28 resize-none bg-background"
                  />
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSendRemarks}
                      disabled={!remarkText.trim() || sending}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                    >
                      <Send className="h-4 w-4" />
                      Send Remarks & Mark Solved
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <Label className="text-xs text-muted-foreground mb-2">Remarks</Label>
                  <div className="rounded-lg border border-dashed border-border/60 bg-muted/30 p-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      {exploringRequest.status === "solved"
                        ? `Resolved. Remarks: "${exploringRequest.authorityRemarks || exploringRequest.adminRemarks || "N/A"}"`
                        : exploringRequest.status === "rejected"
                          ? "This request has been rejected."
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
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Higher Authority &mdash; {groupConfig.label}
            </h1>
            <p className="text-sm text-muted-foreground">
              Review escalated requests for {groupConfig.label.toLowerCase()} and provide final decisions.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/60">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                  <span className="text-3xl font-semibold tracking-tight text-foreground">
                    {stat.value}
                  </span>
                  <span className="text-xs text-muted-foreground">{stat.description}</span>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Escalated Requests Table */}
      <Card className="border-border/60">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileStack className="h-4 w-4 text-muted-foreground" />
              Escalated Requests
              <Badge variant="secondary" className="text-xs ml-1">
                {filteredRequests.length}
              </Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <Select
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val as AuthorityFilter)}
              >
                <SelectTrigger className="w-48 bg-background h-8 text-xs">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                  <SelectItem value="solved">Solved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Inbox className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No escalated requests at this time.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border/60">
                  <TableHead className="text-muted-foreground">Student</TableHead>
                  <TableHead className="text-muted-foreground">Request Summary</TableHead>
                  <TableHead className="text-muted-foreground hidden md:table-cell">Department</TableHead>
                  <TableHead className="text-muted-foreground">Status</TableHead>
                  <TableHead className="text-right text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => {
                  const actionable = isHigherOfficialActionable(request.status)

                  return (
                    <TableRow
                      key={request.id}
                      className="border-border/40 hover:bg-secondary/40 transition-colors"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                            <User className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground">
                              {request.studentName}
                            </span>
                            <span className="text-xs font-mono text-muted-foreground">
                              {request.studentEmail}
                            </span>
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
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                              onClick={() => handleExplore(request)}
                            >
                              <Search className="h-3 w-3" />
                              <span className="hidden lg:inline">Explore</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={(e) => handleReject(request.id, e)}
                            >
                              <XCircle className="h-3 w-3" />
                              <span className="hidden lg:inline">Reject</span>
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {request.status === "solved" ? "Resolved" : "Done"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
