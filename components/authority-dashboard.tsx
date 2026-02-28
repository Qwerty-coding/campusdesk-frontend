"use client"

import { useState, useMemo } from "react"
import {
  ShieldCheck,
  FileStack,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Filter,
  Calendar,
  Building2,
  MessageSquare,
  Save,
  Flag,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import { StatusTracker } from "@/components/status-tracker"
import type { CampusRequest, RequestStatus } from "@/lib/data"
import { STATUS_LABELS, isAuthorityActionable } from "@/lib/data"

type AuthorityFilter = "all" | "escalated" | "authority_review" | "final_approved" | "authority_rejected"

function getStatusBadge(status: RequestStatus) {
  const styles: Record<RequestStatus, string> = {
    submitted: "bg-muted/50 text-foreground border-border",
    department_queue: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    in_review: "bg-chart-2/15 text-chart-2 border-chart-2/30",
    approved: "bg-success/15 text-success border-success/30",
    rejected: "bg-destructive/15 text-destructive border-destructive/30",
    escalated: "bg-warning/15 text-warning border-warning/30",
    authority_review: "bg-warning/15 text-warning border-warning/30",
    final_approved: "bg-success/15 text-success border-success/30",
    authority_rejected: "bg-destructive/15 text-destructive border-destructive/30",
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
}

export function AuthorityDashboard({ requests, onUpdateRequest }: AuthorityDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<AuthorityFilter>("all")
  const [selectedRequest, setSelectedRequest] = useState<CampusRequest | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editRemarks, setEditRemarks] = useState("")
  const [saved, setSaved] = useState(false)

  // Only show escalated / authority-related requests
  const authorityRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === "escalated" ||
          r.status === "authority_review" ||
          r.status === "final_approved" ||
          r.status === "authority_rejected"
      ),
    [requests]
  )

  const pendingCount = authorityRequests.filter((r) => isAuthorityActionable(r.status)).length
  const completedCount = authorityRequests.filter(
    (r) => r.status === "final_approved" || r.status === "authority_rejected"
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

  const handleAction = (id: string, action: "final_approve" | "reject", e: React.MouseEvent) => {
    e.stopPropagation()
    const req = requests.find((r) => r.id === id)
    if (!req) return
    const newStatus: RequestStatus = action === "final_approve" ? "final_approved" : "authority_rejected"
    onUpdateRequest({
      ...req,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleRowClick = (request: CampusRequest) => {
    setSelectedRequest(request)
    setEditRemarks(request.authorityRemarks)
    setDetailOpen(true)
    setSaved(false)
  }

  const handleDetailSave = () => {
    if (!selectedRequest) return
    const updated = {
      ...selectedRequest,
      authorityRemarks: editRemarks,
      updatedAt: new Date().toISOString(),
    }
    onUpdateRequest(updated)
    setSelectedRequest(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleDetailAction = (action: "final_approve" | "reject") => {
    if (!selectedRequest) return
    const newStatus: RequestStatus = action === "final_approve" ? "final_approved" : "authority_rejected"
    const updated = {
      ...selectedRequest,
      status: newStatus,
      authorityRemarks: editRemarks,
      updatedAt: new Date().toISOString(),
    }
    onUpdateRequest(updated)
    setSelectedRequest(updated)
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

  const detailActionable = selectedRequest ? isAuthorityActionable(selectedRequest.status) : false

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
              Higher Authority
            </h1>
            <p className="text-sm text-muted-foreground">
              Review escalated requests and provide final decisions.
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

      {/* Forwarded Requests Table */}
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
                  <SelectItem value="authority_review">Under Review</SelectItem>
                  <SelectItem value="final_approved">Final Approved</SelectItem>
                  <SelectItem value="authority_rejected">Rejected</SelectItem>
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
                <TableHead className="text-muted-foreground">Request Summary</TableHead>
                <TableHead className="text-muted-foreground hidden md:table-cell">Department</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-right text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No escalated requests at this time.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRequests.map((request) => {
                  const actionable = isAuthorityActionable(request.status)

                  return (
                    <TableRow
                      key={request.id}
                      className="border-border/40 cursor-pointer hover:bg-secondary/40 transition-colors"
                      onClick={() => handleRowClick(request)}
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
                              {request.studentId}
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
                              className="h-7 text-xs border-success/30 text-success hover:bg-success/10 hover:text-success"
                              onClick={(e) => handleAction(request.id, "final_approve", e)}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span className="hidden lg:inline">Approve</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={(e) => handleAction(request.id, "reject", e)}
                            >
                              <XCircle className="h-3 w-3" />
                              <span className="hidden lg:inline">Reject</span>
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Done</span>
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

      {/* Detail Panel */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg bg-card border-border overflow-y-auto p-0"
        >
          {selectedRequest && (
            <>
              <SheetHeader className="px-6 pt-6 pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {selectedRequest.id}
                  </span>
                  <Badge
                    variant="outline"
                    className={getDepartmentColor(selectedRequest.department)}
                  >
                    {selectedRequest.department}
                  </Badge>
                </div>
                <SheetTitle className="text-lg text-foreground">
                  {selectedRequest.summary}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Authority review for request {selectedRequest.id}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-6 px-6 py-6">
                {/* Student Info */}
                <div className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-foreground">
                      {selectedRequest.studentName}
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">
                      {selectedRequest.studentId}
                    </span>
                  </div>
                  <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {formatDateTime(selectedRequest.createdAt)}
                  </div>
                </div>

                {/* Status Tracker */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-2">Current Progress</Label>
                  <div className="flex justify-center rounded-lg border border-border/60 bg-background p-4">
                    <StatusTracker status={selectedRequest.status} />
                  </div>
                </div>

                {/* Full Request */}
                <div>
                  <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                    <MessageSquare className="h-3 w-3" />
                    Full Request
                  </Label>
                  <div className="rounded-lg border border-border/60 bg-background p-4">
                    <p className="text-sm text-foreground leading-relaxed">
                      {selectedRequest.requestText}
                    </p>
                  </div>
                </div>

                {/* Admin Remarks (read-only for authority) */}
                {selectedRequest.adminRemarks && (
                  <div>
                    <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
                      <Building2 className="h-3 w-3" />
                      Department Admin Remarks
                    </Label>
                    <div className="rounded-lg border border-border/60 bg-background p-4">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {selectedRequest.adminRemarks}
                      </p>
                    </div>
                  </div>
                )}

                <Separator className="bg-border/40" />

                {/* Authority Remarks */}
                <div className="flex flex-col gap-2">
                  <Label htmlFor="auth-remarks" className="text-xs text-muted-foreground">
                    Authority Remarks
                  </Label>
                  <Textarea
                    id="auth-remarks"
                    placeholder="Add your review notes or decision reasoning..."
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    className="min-h-24 resize-none bg-background"
                  />
                </div>

                {/* Decision Actions */}
                {detailActionable && (
                  <div className="flex flex-col gap-2">
                    <Label className="text-xs text-muted-foreground">Authority Decision</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        variant="outline"
                        className="border-success/30 text-success hover:bg-success/10 hover:text-success"
                        onClick={() => handleDetailAction("final_approve")}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Final Approve
                      </Button>
                      <Button
                        variant="outline"
                        className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleDetailAction("reject")}
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <SheetFooter className="border-t border-border/60 px-6 py-4">
                <Button
                  onClick={handleDetailSave}
                  disabled={editRemarks === selectedRequest.authorityRemarks && !saved}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Save className="h-4 w-4" />
                  {saved ? "Saved!" : "Save Remarks"}
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
