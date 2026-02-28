// lib/api.ts — All backend API calls. Set NEXT_PUBLIC_API_URL in .env.local

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api"

// ── Types ────────────────────────────────────────────────────────────────────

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

export interface CampusRequestAPI {
  id: string
  student_name: string
  student_id: string
  request_text: string
  summary: string
  department: Department
  status: RequestStatus
  remarks: string
  admin_remarks: string
  authority_remarks: string
  ai_confidence?: string
  created_at: string
  updated_at: string
}

export interface StatsSummary {
  total: number
  pending: number
  escalated: number
  approved: number
  rejected: number
  avgResolutionHours: string | null
}

// ── Fetch helper ─────────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(json.error || `API error ${res.status}`)
  }
  return json.data as T
}

// ── API calls ─────────────────────────────────────────────────────────────────

export async function fetchRequests(params?: {
  studentId?: string
  status?: string
  department?: string
}): Promise<CampusRequestAPI[]> {
  const qs = new URLSearchParams()
  if (params?.studentId) qs.set("studentId", params.studentId)
  if (params?.status) qs.set("status", params.status)
  if (params?.department) qs.set("department", params.department)
  const query = qs.toString() ? `?${qs.toString()}` : ""
  return apiFetch<CampusRequestAPI[]>(`/requests${query}`)
}

export async function fetchRequest(id: string): Promise<CampusRequestAPI> {
  return apiFetch<CampusRequestAPI>(`/requests/${id}`)
}

export async function submitRequest(payload: {
  requestText: string
  studentName: string
  studentId: string
}): Promise<CampusRequestAPI> {
  return apiFetch<CampusRequestAPI>("/requests", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateRequestStatus(
  id: string,
  payload: {
    status?: RequestStatus
    adminRemarks?: string
    authorityRemarks?: string
    remarks?: string
  }
): Promise<CampusRequestAPI> {
  return apiFetch<CampusRequestAPI>(`/requests/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function resubmitRequest(
  id: string,
  payload: { requestText: string; studentId: string }
): Promise<CampusRequestAPI> {
  return apiFetch<CampusRequestAPI>(`/requests/${id}/resubmit`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function fetchStats(): Promise<StatsSummary> {
  return apiFetch<StatsSummary>("/requests/stats/summary")
}

// ── Adapter: API snake_case → frontend camelCase ──────────────────────────────
// Keeps ALL existing components working with zero changes.

import type { CampusRequest } from "@/lib/data"

export function adaptRequest(r: CampusRequestAPI): CampusRequest {
  return {
    id: r.id,
    studentName: r.student_name,
    studentId: r.student_id,
    requestText: r.request_text,
    summary: r.summary,
    department: r.department,
    status: r.status,
    remarks: r.remarks,
    adminRemarks: r.admin_remarks,
    authorityRemarks: r.authority_remarks,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

export function adaptRequests(arr: CampusRequestAPI[]): CampusRequest[] {
  return arr.map(adaptRequest)
}
