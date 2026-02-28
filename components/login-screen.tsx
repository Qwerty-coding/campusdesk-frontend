"use client"

import { useState } from "react"
import {
  GraduationCap,
  Briefcase,
  Workflow,
  ArrowLeft,
  Mail,
  Lock,
  LogIn,
  UserPlus,
  AlertCircle,
  Loader2,
  User,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { AppUser, DepartmentGroup } from "@/lib/data"
import { createClient } from "@/lib/supabase/client"

type Step = "pick-role" | "login" | "register"
type RolePick = "student" | "official"

interface LoginScreenProps {
  onLogin: (user: AppUser) => void
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [step, setStep] = useState<Step>("pick-role")
  const [role, setRole] = useState<RolePick | null>(null)

  // Login fields
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  // Register fields
  const [regName, setRegName] = useState("")
  const [regEmail, setRegEmail] = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [regConfirm, setRegConfirm] = useState("")
  const [registerSuccess, setRegisterSuccess] = useState(false)

  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const resetFields = () => {
    setEmail("")
    setPassword("")
    setRegName("")
    setRegEmail("")
    setRegPassword("")
    setRegConfirm("")
    setError("")
    setRegisterSuccess(false)
  }

  const handleRolePick = (picked: RolePick) => {
    setRole(picked)
    resetFields()
    setStep("login")
  }

  const handleBack = () => {
    setStep("pick-role")
    setRole(null)
    resetFields()
  }

  const handleGoRegister = () => {
    resetFields()
    setStep("register")
  }

  const handleGoLogin = () => {
    resetFields()
    setStep("login")
  }

  // ── Login ──────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!email.trim()) return setError("Please enter your email.")
    if (!password.trim()) return setError("Please enter your password.")

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      })

      if (authError || !data.user) {
        setError("Invalid email or password. Please try again.")
        setLoading(false)
        return
      }

      const meta = data.user.user_metadata
      const userRole = meta?.role as string
      const departmentGroup = meta?.department_group as DepartmentGroup | null
      const isAuthority = meta?.is_authority === true
      const displayName = (meta?.display_name as string) || email.split("@")[0]

      if (role === "student" && userRole !== "student") {
        setError("This account is not registered as a student.")
        await supabase.auth.signOut()
        setLoading(false)
        return
      }
      if (role === "official" && userRole !== "official") {
        setError("This account is not registered as an official.")
        await supabase.auth.signOut()
        setLoading(false)
        return
      }

      const user: AppUser = {
        role: userRole as "student" | "official",
        email: data.user.email || email.trim(),
        avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName)}`,
        displayName,
        supabaseId: data.user.id,
        isAuthority,
        ...(userRole === "official" && departmentGroup ? { departmentGroup } : {}),
      }

      onLogin(user)
    } catch {
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  // ── Register ───────────────────────────────────────────
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!regName.trim()) return setError("Please enter your full name.")
    if (!regEmail.trim()) return setError("Please enter your email.")
    if (!regEmail.trim().endsWith("@iitj.ac.in"))
      return setError("Only @iitj.ac.in email addresses are allowed.")
    if (regPassword.length < 6)
      return setError("Password must be at least 6 characters.")
    if (regPassword !== regConfirm)
      return setError("Passwords do not match.")

    setLoading(true)
    try {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email: regEmail.trim(),
        password: regPassword,
        options: {
          data: {
            role: "student",
            display_name: regName.trim(),
            department_group: null,
            is_authority: false,
          },
        },
      })

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes("already registered")) {
          setError("An account with this email already exists. Please sign in.")
        } else {
          setError(signUpError.message)
        }
        setLoading(false)
        return
      }

      setRegisterSuccess(true)
    } catch {
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Workflow className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground text-balance">
              Welcome to AutoFlow
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Campus Request Routing System
            </p>
          </div>
        </div>

        {/* ── Step 1: Pick Role ── */}
        {step === "pick-role" && (
          <div className="flex flex-col gap-4">
            <p className="text-center text-sm font-medium text-muted-foreground">
              How would you like to sign in?
            </p>

            <button
              onClick={() => handleRolePick("student")}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 text-left transition-colors hover:border-primary/50 hover:bg-card/80"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-chart-1/15">
                <GraduationCap className="h-5 w-5 text-chart-1" />
              </div>
              <div>
                <span className="block text-sm font-semibold text-card-foreground">
                  Student
                </span>
                <span className="block text-xs text-muted-foreground">
                  Submit and track your campus requests
                </span>
              </div>
            </button>

            <button
              onClick={() => handleRolePick("official")}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 text-left transition-colors hover:border-primary/50 hover:bg-card/80"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-chart-3/15">
                <Briefcase className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <span className="block text-sm font-semibold text-card-foreground">
                  Official
                </span>
                <span className="block text-xs text-muted-foreground">
                  Review, approve, and manage requests
                </span>
              </div>
            </button>
          </div>
        )}

        {/* ── Step 2: Login ── */}
        {step === "login" && (
          <form onSubmit={handleLogin} className="flex flex-col gap-6">
            <button
              type="button"
              onClick={handleBack}
              className="flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="mb-1 text-base font-semibold text-card-foreground">
                {role === "student" ? "Student Login" : "Official Login"}
              </h2>
              <p className="mb-5 text-xs text-muted-foreground">
                {role === "student"
                  ? "Sign in with your college credentials."
                  : "Sign in with your official credentials. Your department will be detected automatically."}
              </p>

              <div className="flex flex-col gap-2">
                <Label htmlFor="login-email" className="text-xs font-medium text-muted-foreground">
                  Email
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder={role === "student" ? "b25cm1003@iitj.ac.in" : "abc@iitj.ac.in"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    autoFocus
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <Label htmlFor="login-password" className="text-xs font-medium text-muted-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}

              <Button type="submit" className="mt-6 w-full gap-2" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </>
                )}
              </Button>
            </div>

            {/* Register link — students only */}
            {role === "student" && (
              <p className="text-center text-xs text-muted-foreground">
                New student?{" "}
                <button
                  type="button"
                  onClick={handleGoRegister}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  Create an account
                </button>
              </p>
            )}
          </form>
        )}

        {/* ── Step 3: Register ── */}
        {step === "register" && (
          <div className="flex flex-col gap-6">
            <button
              type="button"
              onClick={handleGoLogin}
              className="flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </button>

            {registerSuccess ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <div className="mb-4 flex justify-center">
                  <CheckCircle2 className="h-10 w-10 text-green-500" />
                </div>
                <h2 className="mb-1 text-base font-semibold text-card-foreground">
                  Account created!
                </h2>
                <p className="mb-5 text-xs text-muted-foreground">
                  Check your inbox at <span className="font-medium text-foreground">{regEmail}</span> to confirm your email, then sign in.
                </p>
                <Button variant="outline" className="w-full" onClick={handleGoLogin}>
                  Go to Sign In
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-1 text-base font-semibold text-card-foreground">
                    Student Registration
                  </h2>
                  <p className="mb-5 text-xs text-muted-foreground">
                    Create your account using your IITJ college email.
                  </p>

                  {/* Full Name */}
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="reg-name" className="text-xs font-medium text-muted-foreground">
                      Full Name
                    </Label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-name"
                        type="text"
                        placeholder="Your full name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="pl-9"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="mt-4 flex flex-col gap-2">
                    <Label htmlFor="reg-email" className="text-xs font-medium text-muted-foreground">
                      College Email
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="b25cm1000@iitj.ac.in"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="mt-4 flex flex-col gap-2">
                    <Label htmlFor="reg-password" className="text-xs font-medium text-muted-foreground">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-password"
                        type="password"
                        placeholder="At least 6 characters"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="mt-4 flex flex-col gap-2">
                    <Label htmlFor="reg-confirm" className="text-xs font-medium text-muted-foreground">
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-confirm"
                        type="password"
                        placeholder="Re-enter your password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                      <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                      <p className="text-xs text-destructive">{error}</p>
                    </div>
                  )}

                  <Button type="submit" className="mt-6 w-full gap-2" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Create Account
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            <p className="text-center text-xs text-muted-foreground">
              Already have an account?{" "}
              <button
                type="button"
                onClick={handleGoLogin}
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                Sign in
              </button>
            </p>
          </div>
        )}

        <p className="mt-8 text-center text-[11px] text-muted-foreground">
          AutoFlow Campus Routing &middot; Secure Access
        </p>
      </div>
    </div>
  )
}