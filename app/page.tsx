"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { AppSidebar, type View } from "@/components/app-sidebar"
import { MobileNav } from "@/components/mobile-nav"
import { StudentView } from "@/components/student-view"
import { AdminDashboard } from "@/components/admin-dashboard"
import { AuthorityDashboard } from "@/components/authority-dashboard"
import { LoginScreen } from "@/components/login-screen"
import { ProfileMenu } from "@/components/profile-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { ShieldCheck, Loader2 } from "lucide-react"
import type { CampusRequest, AppUser } from "@/lib/data"
import { defaultViewForUser, dbRowToRequest, DEPARTMENT_GROUPS } from "@/lib/data"
import { createClient } from "@/lib/supabase/client"

export default function HomePage() {
  const [user, setUser] = useState<AppUser | null>(null)
  const [currentView, setCurrentView] = useState<View>("student")
  const [requests, setRequests] = useState<CampusRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [seeded, setSeeded] = useState(false)
  const realtimeChannelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null)

  // Seed users on first load
  useEffect(() => {
    if (seeded) return
    setSeeded(true)
    fetch("/api/seed", { method: "POST" }).catch(() => {})
  }, [seeded])

  // Fetch requests
  const fetchRequests = useCallback(async (loggedInUser: AppUser) => {
    setLoading(true)
    try {
      const supabase = createClient()
      if (loggedInUser.role === "student") {
        const { data, error } = await supabase
          .from("requests")
          .select("*")
          .eq("user_id", loggedInUser.supabaseId)
          .order("created_at", { ascending: false })
        if (!error && data) setRequests(data.map(dbRowToRequest))
      } else {
        const deptGroup = loggedInUser.departmentGroup
        if (deptGroup && DEPARTMENT_GROUPS[deptGroup]) {
          const departments = DEPARTMENT_GROUPS[deptGroup].departments
          const { data, error } = await supabase
            .from("requests")
            .select("*")
            .in("department", departments)
            .order("created_at", { ascending: false })
          if (!error && data) setRequests(data.map(dbRowToRequest))
        }
      }
    } catch {
      // handle silently
    } finally {
      setLoading(false)
    }
  }, [])

  // Setup realtime subscription so UI updates live
  const setupRealtime = useCallback((loggedInUser: AppUser) => {
    const supabase = createClient()

    // Cleanup previous channel
    if (realtimeChannelRef.current) {
      supabase.removeChannel(realtimeChannelRef.current)
    }

    const channel = supabase
      .channel("requests-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requests" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newReq = dbRowToRequest(payload.new as Record<string, unknown>)
            // Students only see their own
            if (loggedInUser.role === "student" && newReq.userId !== loggedInUser.supabaseId) return
            // Officials filter by department
            if (loggedInUser.role === "official" && loggedInUser.departmentGroup) {
              const depts = DEPARTMENT_GROUPS[loggedInUser.departmentGroup].departments
              if (!depts.includes(newReq.department)) return
            }
            setRequests((prev) => [newReq, ...prev])
          } else if (payload.eventType === "UPDATE") {
            const updatedReq = dbRowToRequest(payload.new as Record<string, unknown>)
            setRequests((prev) =>
              prev.map((r) => (r.id === updatedReq.id ? updatedReq : r))
            )
          } else if (payload.eventType === "DELETE") {
            setRequests((prev) => prev.filter((r) => r.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    realtimeChannelRef.current = channel
  }, [])

  // Cleanup realtime on unmount
  useEffect(() => {
    return () => {
      if (realtimeChannelRef.current) {
        const supabase = createClient()
        supabase.removeChannel(realtimeChannelRef.current)
      }
    }
  }, [])

  const handleLogin = useCallback(
    (loggedInUser: AppUser) => {
      setUser(loggedInUser)
      setCurrentView(defaultViewForUser(loggedInUser) as View)
      fetchRequests(loggedInUser)
      setupRealtime(loggedInUser)
    },
    [fetchRequests, setupRealtime]
  )

  const handleLogout = useCallback(async () => {
    const supabase = createClient()
    if (realtimeChannelRef.current) {
      supabase.removeChannel(realtimeChannelRef.current)
    }
    await supabase.auth.signOut()
    setUser(null)
    setCurrentView("student")
    setRequests([])
  }, [])

  // Update request (admin/authority) — optimistic with Supabase persist
  const handleUpdateRequest = useCallback(async (updated: CampusRequest) => {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    const supabase = createClient()
    const { error } = await supabase
      .from("requests")
      .update({
        status: updated.status,
        remarks: updated.remarks,
        admin_remarks: updated.adminRemarks,
        authority_remarks: updated.authorityRemarks,
        updated_at: new Date().toISOString(),
      })
      .eq("id", updated.id)

    if (error) {
      console.error("Update failed:", error)
      // Rollback optimistic update by refetching
      if (user) fetchRequests(user)
    }
  }, [user, fetchRequests])

  // Submit new request (student)
  const handleSubmitRequest = useCallback(
    async (text: string, classifiedDept: string, summary: string) => {
      if (!user) return
      const supabase = createClient()

      // Use atomic DB function to get next counter (fixes race condition)
      const { data: counterData, error: counterError } = await supabase
        .rpc("increment_request_counter")

      if (counterError) {
        console.error("Counter error:", counterError)
        return
      }

      const requestId = `REQ-${String(counterData).padStart(3, "0")}`

      const { data, error } = await supabase
        .from("requests")
        .insert({
          request_id: requestId,
          student_email: user.email,
          student_name: user.displayName,
          request_text: text,
          summary,
          department: classifiedDept,
          status: "submitted",
          remarks: "",
          admin_remarks: "",
          authority_remarks: "",
          user_id: user.supabaseId,
        })
        .select()
        .single()

      if (!error && data) {
        // Realtime will handle the UI update, but add locally too for instant feedback
        setRequests((prev) => [dbRowToRequest(data), ...prev])
      }
    },
    [user]
  )

  // Revise and resubmit a rejected request (student)
  const handleReviseRequest = useCallback(
    async (requestId: string, newText: string) => {
      // Re-classify with AI
      let department = "General"
      let summary = newText.length > 50 ? newText.slice(0, 50) + "..." : newText

      try {
        const res = await fetch("/api/classify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: newText }),
        })
        if (res.ok) {
          const result = await res.json()
          department = result.department
          summary = result.summary
        }
      } catch {
        // Use defaults
      }

      // Optimistic update
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                requestText: newText,
                summary,
                department: department as CampusRequest["department"],
                status: "submitted" as const,
                remarks: "",
                adminRemarks: "",
                authorityRemarks: "",
                updatedAt: new Date().toISOString(),
              }
            : r
        )
      )

      // Persist to DB
      const supabase = createClient()
      await supabase
        .from("requests")
        .update({
          request_text: newText,
          summary,
          department,
          status: "submitted",
          remarks: "",
          admin_remarks: "",
          authority_remarks: "",
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId)
    },
    []
  )

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />
  }

  const isOfficial = user.role === "official"
  const showSidebar = !isOfficial

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      {showSidebar && (
        <MobileNav currentView={currentView} onViewChange={setCurrentView} userRole={user.role} />
      )}
      {showSidebar && (
        <div className="hidden lg:flex">
          <AppSidebar currentView={currentView} onViewChange={setCurrentView} userRole={user.role} />
        </div>
      )}

      <main className="flex-1 overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-border px-4 py-2 lg:px-8">
          <div className="flex items-center gap-3">
            {isOfficial && (
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                  <span className="text-xs font-bold text-primary-foreground">AF</span>
                </div>
                <span className="text-sm font-semibold text-foreground hidden sm:inline">AutoFlow</span>
              </div>
            )}
            {user.isAuthority && (
              <Badge variant="outline" className="gap-1.5 border-warning/40 bg-warning/10 text-warning text-xs">
                <ShieldCheck className="h-3 w-3" />
                Higher Authority
              </Badge>
            )}
          </div>
          <ProfileMenu user={user} onLogout={handleLogout} />
        </div>

        <ScrollArea className="h-[calc(100%-49px)]">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
              {currentView === "student" && (
                <StudentView
                  requests={requests}
                  onSubmitRequest={handleSubmitRequest}
                  onReviseRequest={handleReviseRequest}
                  userId={user.supabaseId}
                />
              )}
              {(currentView === "security" ||
                currentView === "academics" ||
                currentView === "hostel" ||
                currentView === "general") && (
                <>
                  {user.isAuthority ? (
                    <AuthorityDashboard
                      requests={requests}
                      onUpdateRequest={handleUpdateRequest}
                      departmentGroup={user.departmentGroup!}
                    />
                  ) : (
                    <AdminDashboard
                      requests={requests}
                      onUpdateRequest={handleUpdateRequest}
                      departmentGroup={user.departmentGroup!}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </ScrollArea>
      </main>
    </div>
  )
}
