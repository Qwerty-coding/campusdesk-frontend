export type RequestStatus =
  | "submitted"
  | "escalated"
  | "solved"
  | "rejected"

export type Department =
  | "Academic"
  | "Hostel"
  | "Finance"
  | "Examination"
  | "Library"
  | "IT Services"
  | "Security"
  | "Health Services"
  | "Sports"
  | "Placement Cell"
  | "Administration"
  | "General"

export interface Notification {
  id: string
  requestId: string
  message: string
  type: "solved" | "rejected" | "info"
  read: boolean
  createdAt: string
}

export interface CampusRequest {
  id: string
  requestId: string
  studentName: string
  studentEmail: string
  requestText: string
  summary: string
  department: Department
  status: RequestStatus
  remarks: string
  adminRemarks: string
  authorityRemarks: string
  createdAt: string
  updatedAt: string
  userId: string
}

export const STATUS_LABELS: Record<RequestStatus, string> = {
  submitted: "Pending",
  escalated: "Escalated",
  solved: "Solved",
  rejected: "Rejected",
}

/**
 * For the student: map internal status to a simple display label.
 */
export function getStudentStatusLabel(status: RequestStatus): "Pending" | "Solved" | "Rejected" {
  if (status === "solved") return "Solved"
  if (status === "rejected") return "Rejected"
  return "Pending" // submitted or escalated both show as "Pending" to the student
}

// Check if a lower official can act on a request
export function isLowerOfficialActionable(status: RequestStatus): boolean {
  return status === "submitted"
}

// Check if a higher official can act on a request
export function isHigherOfficialActionable(status: RequestStatus): boolean {
  return status === "escalated"
}

// Department group types for dashboards
export type DepartmentGroup = "security" | "academics" | "hostel" | "general"

export interface DepartmentGroupConfig {
  id: DepartmentGroup
  label: string
  description: string
  departments: Department[]
}

export const DEPARTMENT_GROUPS: Record<DepartmentGroup, DepartmentGroupConfig> = {
  security: {
    id: "security",
    label: "Security Office",
    description: "Manage security, finance, and IT requests.",
    departments: ["Finance", "Security", "IT Services"],
  },
  academics: {
    id: "academics",
    label: "School of Academics",
    description: "Manage academic, examination, and library requests.",
    departments: ["Academic", "Examination", "Library", "Placement Cell"],
  },
  hostel: {
    id: "hostel",
    label: "Hostel Affairs",
    description: "Manage hostel, health, sports, and admin requests.",
    departments: ["Hostel", "Health Services", "Sports", "Administration"],
  },
  general: {
    id: "general",
    label: "General Affairs",
    description: "Manage general campus requests that do not belong to a specific department.",
    departments: ["General"],
  },
}

// ── Auth / User types ──────────────────────────────────────

export type UserRole = "student" | "official"

export interface AppUser {
  role: UserRole
  email: string
  avatarUrl: string
  displayName: string
  supabaseId: string
  /** Only set when role === "official" */
  departmentGroup?: DepartmentGroup
  /** Whether this official is the higher authority for their department group */
  isAuthority: boolean
}

/**
 * Map an official's department to the sidebar View they should land on.
 * Students always land on "student".
 */
export function defaultViewForUser(user: AppUser): "student" | "security" | "academics" | "hostel" | "general" {
  if (user.role === "student") return "student"
  return user.departmentGroup ?? "general"
}

/**
 * Convert a Supabase DB row to a CampusRequest.
 */
export function dbRowToRequest(row: Record<string, unknown>): CampusRequest {
  return {
    id: row.id as string,
    requestId: row.request_id as string,
    studentName: row.student_name as string,
    studentEmail: row.student_email as string,
    requestText: row.request_text as string,
    summary: row.summary as string,
    department: row.department as Department,
    status: row.status as RequestStatus,
    remarks: (row.remarks as string) || "",
    adminRemarks: (row.admin_remarks as string) || "",
    authorityRemarks: (row.authority_remarks as string) || "",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    userId: row.user_id as string,
  }
}
