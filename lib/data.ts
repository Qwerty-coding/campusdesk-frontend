export type RequestStatus =
  | "submitted"
  | "department_queue"
  | "in_review"
  | "approved"
  | "rejected"
  | "escalated"
  | "authority_review"
  | "final_approved"
  | "authority_rejected"

export type Department = "Academic" | "Hostel" | "Finance" | "Examination" | "Library"

export interface Notification {
  id: string
  requestId: string
  message: string
  type: "approved" | "rejected" | "info"
  read: boolean
  createdAt: string
}

export interface CampusRequest {
  id: string
  studentName: string
  studentId: string
  requestText: string
  summary: string
  department: Department
  status: RequestStatus
  remarks: string
  adminRemarks: string
  authorityRemarks: string
  createdAt: string
  updatedAt: string
}

export const STATUS_LABELS: Record<RequestStatus, string> = {
  submitted: "Submitted",
  department_queue: "Dept. Queue",
  in_review: "In Review",
  approved: "Approved",
  rejected: "Rejected",
  escalated: "Escalated",
  authority_review: "Authority Review",
  final_approved: "Final Approved",
  authority_rejected: "Authority Rejected",
}

// Normal (non-escalated) flow for the department admin
export const DEPT_STATUS_FLOW: RequestStatus[] = [
  "submitted",
  "department_queue",
  "in_review",
  "approved",
]

// Escalation flow that continues through higher authority
export const ESCALATION_STATUS_FLOW: RequestStatus[] = [
  "submitted",
  "department_queue",
  "in_review",
  "escalated",
  "authority_review",
  "final_approved",
]

export const DUMMY_REQUESTS: CampusRequest[] = [
  {
    id: "REQ-001",
    studentName: "Aarav Sharma",
    studentId: "CS2024001",
    requestText: "I need a bonafide certificate for a bank loan application.",
    summary: "Bonafide certificate for bank loan",
    department: "Academic",
    status: "approved",
    remarks: "",
    adminRemarks: "Verified student enrollment. Certificate issued.",
    authorityRemarks: "",
    createdAt: "2026-02-20T09:30:00Z",
    updatedAt: "2026-02-22T14:00:00Z",
  },
  {
    id: "REQ-002",
    studentName: "Priya Patel",
    studentId: "EC2024015",
    requestText: "My hostel room AC is not working since last week. Please get it repaired.",
    summary: "Hostel AC repair request",
    department: "Hostel",
    status: "department_queue",
    remarks: "",
    adminRemarks: "",
    authorityRemarks: "",
    createdAt: "2026-02-24T11:00:00Z",
    updatedAt: "2026-02-24T11:30:00Z",
  },
  {
    id: "REQ-003",
    studentName: "Rohan Mehta",
    studentId: "ME2024042",
    requestText: "I want to apply for the tuition fee installment plan for this semester.",
    summary: "Fee installment plan application",
    department: "Finance",
    status: "in_review",
    remarks: "",
    adminRemarks: "Checking fee payment history.",
    authorityRemarks: "",
    createdAt: "2026-02-23T08:15:00Z",
    updatedAt: "2026-02-25T10:00:00Z",
  },
  {
    id: "REQ-004",
    studentName: "Sneha Reddy",
    studentId: "CS2024078",
    requestText: "I need my previous semester mark sheet re-issued. The original was damaged.",
    summary: "Mark sheet re-issue",
    department: "Examination",
    status: "submitted",
    remarks: "",
    adminRemarks: "",
    authorityRemarks: "",
    createdAt: "2026-02-26T14:45:00Z",
    updatedAt: "2026-02-26T14:45:00Z",
  },
  {
    id: "REQ-005",
    studentName: "Vikram Singh",
    studentId: "EE2024033",
    requestText: "Request to extend my library book return deadline by two weeks due to exams.",
    summary: "Library book deadline extension",
    department: "Library",
    status: "final_approved",
    remarks: "",
    adminRemarks: "Forwarded to dean for policy exception.",
    authorityRemarks: "Extension approved as a one-time exception.",
    createdAt: "2026-02-19T16:00:00Z",
    updatedAt: "2026-02-21T09:30:00Z",
  },
  {
    id: "REQ-006",
    studentName: "Ananya Gupta",
    studentId: "CS2024089",
    requestText: "I need a no-dues certificate for my final semester clearance process.",
    summary: "No-dues certificate request",
    department: "Finance",
    status: "authority_review",
    remarks: "",
    adminRemarks: "Needs clearance from multiple departments. Escalated.",
    authorityRemarks: "",
    createdAt: "2026-02-22T10:00:00Z",
    updatedAt: "2026-02-25T16:30:00Z",
  },
  {
    id: "REQ-007",
    studentName: "Karthik Nair",
    studentId: "ME2024061",
    requestText: "Request for hostel room change to ground floor due to leg injury.",
    summary: "Hostel room change request",
    department: "Hostel",
    status: "escalated",
    remarks: "",
    adminRemarks: "Medical certificate verified. Needs warden approval.",
    authorityRemarks: "",
    createdAt: "2026-02-25T07:45:00Z",
    updatedAt: "2026-02-26T11:00:00Z",
  },
  {
    id: "REQ-008",
    studentName: "Divya Krishnan",
    studentId: "EC2024029",
    requestText: "Requesting permission to access the digital library resources remotely.",
    summary: "Remote library access request",
    department: "Library",
    status: "rejected",
    remarks: "",
    adminRemarks: "Remote access is restricted to faculty only.",
    authorityRemarks: "",
    createdAt: "2026-02-18T13:20:00Z",
    updatedAt: "2026-02-20T08:00:00Z",
  },
  {
    id: "REQ-009",
    studentName: "Aarav Sharma",
    studentId: "CS2024001",
    requestText: "I need to apply for a semester leave due to a family medical emergency.",
    summary: "Semester leave application",
    department: "Academic",
    status: "authority_review",
    remarks: "",
    adminRemarks: "Documents verified. Forwarded to Dean for approval.",
    authorityRemarks: "",
    createdAt: "2026-02-25T10:00:00Z",
    updatedAt: "2026-02-27T09:00:00Z",
  },
  {
    id: "REQ-010",
    studentName: "Aarav Sharma",
    studentId: "CS2024001",
    requestText: "Request to waive the late fee for hostel payment. I had a bank issue.",
    summary: "Late fee waiver request",
    department: "Finance",
    status: "rejected",
    remarks: "",
    adminRemarks: "Late fee waiver not applicable per policy.",
    authorityRemarks: "",
    createdAt: "2026-02-21T15:30:00Z",
    updatedAt: "2026-02-23T11:00:00Z",
  },
]

// Requests for the "current student" (Aarav Sharma)
export const MY_REQUESTS = DUMMY_REQUESTS.filter(
  (r) => r.studentId === "CS2024001"
)

// Check if a request has been escalated (past or present)
export function isEscalatedPath(status: RequestStatus): boolean {
  return (
    status === "escalated" ||
    status === "authority_review" ||
    status === "final_approved" ||
    status === "authority_rejected"
  )
}

// Statuses that are terminal (no further dept admin action)
export function isTerminalStatus(status: RequestStatus): boolean {
  return (
    status === "approved" ||
    status === "rejected" ||
    status === "final_approved" ||
    status === "authority_rejected"
  )
}

// Statuses that are actionable by dept admin
export function isDeptActionable(status: RequestStatus): boolean {
  return (
    status === "submitted" ||
    status === "department_queue" ||
    status === "in_review"
  )
}

// Statuses that are actionable by higher authority
export function isAuthorityActionable(status: RequestStatus): boolean {
  return status === "escalated" || status === "authority_review"
}
