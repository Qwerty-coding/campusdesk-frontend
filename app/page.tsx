"use client"

import { useState, useCallback, useEffect } from "react"
import { AppSidebar, type View } from "@/components/app-sidebar"
import { MobileNav } from "@/components/mobile-nav"
import { StudentView } from "@/components/student-view"
import { AdminDashboard } from "@/components/admin-dashboard"
import { AuthorityDashboard } from "@/components/authority-dashboard"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { CampusRequest } from "@/lib/data"
import {
  fetchRequests,
  submitRequest,
  updateRequestStatus,
  resubmitRequest,
  adaptRequests,
  adaptRequest,
  type RequestStatus,
} from "@/lib/api"

// Logged-in student (hardcoded for demo — replace with real auth later)
const CURRENT_STUDENT = { name: "Aarav Sharma", id: "CS2024001" }

export default function HomePage() {
  const [currentView, setCurrentView] = useState<View>("student")
  const [requests, setRequests] = useState<CampusRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadRequests = useCallback(async () => {
    try {
      setError(null)
      const data = await fetchRequests()
      setRequests(adaptRequests(data))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load requests"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRequests()
    const interval = setInterval(loadRequests, 30_000)
    return () => clearInterval(interval)
  }, [loadRequests])

  const handleSubmitRequest = useCallback(async (text: string) => {
    try {
      const raw = await submitRequest({
        requestText: text,
        studentName: CURRENT_STUDENT.name,
        studentId: CURRENT_STUDENT.id,
      })
      setRequests((prev) => [adaptRequest(raw), ...prev])
    } catch (err) {
      console.error("Submit failed:", err)
      alert("Failed to submit request. Please try again.")
    }
  }, [])

  const handleReviseRequest = useCallback(async (requestId: string, newText: string) => {
    try {
      const raw = await resubmitRequest(requestId, {
        requestText: newText,
        studentId: CURRENT_STUDENT.id,
      })
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? adaptRequest(raw) : r))
      )
    } catch (err) {
      console.error("Resubmit failed:", err)
      alert("Failed to resubmit request. Please try again.")
    }
  }, [])

  const handleUpdateRequest = useCallback(async (updated: CampusRequest) => {
    // Optimistic update — UI feels instant
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    try {
      const raw = await updateRequestStatus(updated.id, {
        status: updated.status as RequestStatus,
        adminRemarks: updated.adminRemarks,
        authorityRemarks: updated.authorityRemarks,
        remarks: updated.remarks,
      })
      setRequests((prev) =>
        prev.map((r) => (r.id === updated.id ? adaptRequest(raw) : r))
      )
    } catch (err) {
      console.error("Update failed:", err)
      loadRequests()
      alert("Failed to update request. Changes reverted.")
    }
  }, [loadRequests])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading CampusDesk...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 max-w-sm text-center px-4">
          <p className="text-sm font-medium text-destructive">Could not connect to server</p>
          <p className="text-xs text-muted-foreground">{error}</p>
          <button
            onClick={loadRequests}
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <MobileNav currentView={currentView} onViewChange={setCurrentView} />
      <div className="hidden lg:flex">
        <AppSidebar currentView={currentView} onViewChange={setCurrentView} />
      </div>
      <main className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
            {currentView === "student" && (
              <StudentView
                requests={requests}
                onSubmitRequest={handleSubmitRequest}
                onReviseRequest={handleReviseRequest}
              />
            )}
            {currentView === "admin" && (
              <AdminDashboard
                requests={requests}
                onUpdateRequest={handleUpdateRequest}
              />
            )}
            {currentView === "authority" && (
              <AuthorityDashboard
                requests={requests}
                onUpdateRequest={handleUpdateRequest}
              />
            )}
          </div>
        </ScrollArea>
      </main>
    </div>
  )
}
