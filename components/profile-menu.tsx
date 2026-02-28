"use client"

import { useState } from "react"
import { LogOut, User, ShieldCheck } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AppUser } from "@/lib/data"
import { DEPARTMENT_GROUPS } from "@/lib/data"

interface ProfileMenuProps {
  user: AppUser
  onLogout: () => void
}

function getInitials(name: string): string {
  return name
    .split(/[\s._-]/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("")
}

function getDeptLabel(user: AppUser): string {
  if (user.role === "student") return "Student"
  if (!user.departmentGroup) return "Official"
  return DEPARTMENT_GROUPS[user.departmentGroup]?.label ?? "Official"
}

export function ProfileMenu({ user, onLogout }: ProfileMenuProps) {
  const [profileOpen, setProfileOpen] = useState(false)
  const initials = getInitials(user.displayName)
  const deptLabel = getDeptLabel(user)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-border transition-shadow hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Open profile menu"
          >
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatarUrl} alt={user.displayName} />
              <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onSelect={() => setProfileOpen(true)}
            className="gap-2 text-sm"
          >
            <User className="h-4 w-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={onLogout}
            className="gap-2 text-sm text-destructive focus:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Profile sheet */}
      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent side="right" className="w-80 bg-card p-0">
          <SheetTitle className="sr-only">Profile</SheetTitle>

          {/* Header */}
          <div className="flex flex-col items-center gap-4 border-b border-border px-6 pt-10 pb-8">
            <Avatar className="h-20 w-20 ring-2 ring-primary/20">
              <AvatarImage src={user.avatarUrl} alt={user.displayName} />
              <AvatarFallback className="bg-primary/15 text-lg font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="text-center">
              <p className="text-sm font-semibold text-card-foreground">
                {user.displayName}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{deptLabel}</p>
              {user.isAuthority && (
                <Badge variant="outline" className="mt-2 gap-1 border-warning/40 bg-warning/10 text-warning text-xs">
                  <ShieldCheck className="h-3 w-3" />
                  Higher Authority
                </Badge>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col gap-5 px-6 py-6">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Email
              </span>
              <span className="text-sm text-foreground break-all">
                {user.email}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Role
              </span>
              <span className="text-sm capitalize text-foreground">
                {user.role}
              </span>
            </div>

            {user.role === "official" && (
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Department
                </span>
                <span className="text-sm text-foreground">{deptLabel}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-auto border-t border-border px-6 py-4">
            <Button
              variant="destructive"
              size="sm"
              className="w-full gap-2"
              onClick={() => {
                setProfileOpen(false)
                onLogout()
              }}
            >
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
