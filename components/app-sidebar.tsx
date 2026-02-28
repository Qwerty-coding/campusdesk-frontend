"use client"

import { useState } from "react"
import {
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Workflow,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type View = "student" | "admin" | "authority"

interface AppSidebarProps {
  currentView: View
  onViewChange: (view: View) => void
}

export function AppSidebar({ currentView, onViewChange }: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  const navItems = [
    {
      id: "student" as const,
      label: "Student Portal",
      icon: GraduationCap,
      description: "Submit & track requests",
    },
    {
      id: "admin" as const,
      label: "Dept. Admin",
      icon: LayoutDashboard,
      description: "Review & route requests",
    },
    {
      id: "authority" as const,
      label: "Higher Authority",
      icon: ShieldCheck,
      description: "Final approvals",
    },
  ]

  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
          <Workflow className="h-4 w-4 text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-semibold text-sidebar-foreground truncate">
              AutoFlow
            </span>
            <span className="text-[10px] text-muted-foreground truncate">
              Campus Request Routing
            </span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-1 p-3">
        <span className={cn(
          "mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground",
          collapsed && "sr-only"
        )}>
          Roles
        </span>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              currentView === item.id
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon className={cn(
              "h-4.5 w-4.5 shrink-0",
              currentView === item.id ? "text-primary" : "text-muted-foreground"
            )} />
            {!collapsed && (
              <div className="flex flex-col items-start overflow-hidden">
                <span className="truncate font-medium">{item.label}</span>
                <span className="truncate text-[10px] text-muted-foreground">
                  {item.description}
                </span>
              </div>
            )}
          </button>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-muted-foreground hover:text-foreground"
        >
          {collapsed ? (
            <PanelLeft className="h-4 w-4" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" />
              <span className="ml-2">Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  )
}
