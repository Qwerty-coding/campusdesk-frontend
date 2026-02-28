import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

const USERS = [
  // Students
  {
    email: "b25cm1003@iitj.ac.in",
    password: "aditya",
    metadata: { role: "student", department_group: null, is_authority: false, display_name: "Aditya" },
  },
  {
    email: "b25cm1008@iitj.ac.in",
    password: "arush",
    metadata: { role: "student", department_group: null, is_authority: false, display_name: "Arush" },
  },
  {
    email: "b25ee1009@iitj.ac.in",
    password: "ashhar",
    metadata: { role: "student", department_group: null, is_authority: false, display_name: "Ashhar" },
  },
  // Security officials: abc = higher, xyz = lower
  {
    email: "abc@iitj.ac.in",
    password: "abc",
    metadata: { role: "official", department_group: "security", is_authority: true, display_name: "Security Authority" },
  },
  {
    email: "xyz@iitj.ac.in",
    password: "xyz",
    metadata: { role: "official", department_group: "security", is_authority: false, display_name: "Security Admin" },
  },
  // Academic officials: aaa = higher, bbb = lower
  {
    email: "aaa@iitj.ac.in",
    password: "aaa",
    metadata: { role: "official", department_group: "academics", is_authority: true, display_name: "Academics Authority" },
  },
  {
    email: "bbb@iitj.ac.in",
    password: "bbb",
    metadata: { role: "official", department_group: "academics", is_authority: false, display_name: "Academics Admin" },
  },
  // Hostel officials: ccc = higher, ddd = lower
  {
    email: "ccc@iitj.ac.in",
    password: "ccc",
    metadata: { role: "official", department_group: "hostel", is_authority: true, display_name: "Hostel Authority" },
  },
  {
    email: "ddd@iitj.ac.in",
    password: "ddd",
    metadata: { role: "official", department_group: "hostel", is_authority: false, display_name: "Hostel Admin" },
  },
  // General officials: a = higher, b = lower
  {
    email: "a@iitj.ac.in",
    password: "a",
    metadata: { role: "official", department_group: "general", is_authority: true, display_name: "General Authority" },
  },
  {
    email: "b@iitj.ac.in",
    password: "b",
    metadata: { role: "official", department_group: "general", is_authority: false, display_name: "General Admin" },
  },
]

export async function POST() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Missing Supabase env vars" },
      { status: 500 }
    )
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const results: Array<{ email: string; status: string; error?: string }> = []

  for (const user of USERS) {
    const { error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: user.metadata,
    })

    if (error) {
      // If user already exists, try updating instead
      if (error.message.includes("already been registered")) {
        const { data: listData } = await supabase.auth.admin.listUsers()
        const existing = listData?.users?.find((u) => u.email === user.email)
        if (existing) {
          await supabase.auth.admin.updateUser(existing.id, {
            password: user.password,
            user_metadata: user.metadata,
          })
          results.push({ email: user.email, status: "updated" })
          continue
        }
      }
      results.push({ email: user.email, status: "error", error: error.message })
    } else {
      results.push({ email: user.email, status: "created" })
    }
  }

  return NextResponse.json({ results })
}
