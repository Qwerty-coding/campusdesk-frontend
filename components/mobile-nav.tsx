"use client"

import {
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Workflow,
  Menu,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet"
import { useState } from "react"
import type { View } from "@/components/app-sidebar"

interface MobileNavProps {
  currentView: View
  onViewChange: (view: View) => void
}

export function MobileNav({ currentView, onViewChange }: MobileNavProps) {
  const [open, setOpen] = useState(false)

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
    <div className="flex items-center justify-between border-b border-border bg-sidebar px-4 py-3 lg:hidden">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Workflow className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-semibold text-foreground">AutoFlow</span>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 bg-sidebar border-sidebar-border p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Workflow className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-sidebar-foreground">AutoFlow</span>
              <span className="text-[10px] text-muted-foreground">Campus Request Routing</span>
            </div>
          </div>
          <nav className="flex flex-col gap-1 p-3">
            <span className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Roles
            </span>
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onViewChange(item.id)
                  setOpen(false)
                }}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  currentView === item.id
                    ? "bg-sidebar-accent text-sidebar-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                )}
              >
                <item.icon className={cn(
                  "h-4.5 w-4.5 shrink-0",
                  currentView === item.id ? "text-primary" : "text-muted-foreground"
                )} />
                <div className="flex flex-col items-start">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-[10px] text-muted-foreground">{item.description}</span>
                </div>
              </button>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}
