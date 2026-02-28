# AutoFlow — What Changed & How to Deploy

## Files to replace in your GitHub repo (frontend folder)
Copy EVERYTHING from this zip into your frontend folder, replacing all existing files.
Delete pnpm-lock.yaml if it exists. Keep your existing .env.local.

---

## Bugs fixed vs original v0 code

1. **AI classification** — original used OpenAI (missing key). Fixed to use your Anthropic key directly via fetch, with keyword fallback if API is down.

2. **Admin can now Reject** — original had no reject button for lower officials. Now has Explore (Solve/Reject with remarks) + quick Escalate + quick Reject on the table.

3. **Student Revise & Resubmit** — original had the function wired but no UI. Now fully working: rejected requests show a "Revise" badge, notifications have a "Revise & Resubmit →" link, and detail view has a Revise button.

4. **Realtime updates** — original required logout/login to see status changes. Now uses Supabase realtime — admin approves, student sees it instantly.

5. **Race condition in REQ counter** — two simultaneous submissions could get the same REQ-001. Fixed with atomic DB function `increment_request_counter()`.

6. **Removed unused AI SDK packages** — `ai`, `@ai-sdk/react` were in package.json but caused install issues. Removed.

---

## New Vercel environment variables needed

Add these 3 in Vercel → Settings → Environment Variables:

  NEXT_PUBLIC_SUPABASE_URL      = https://your-project.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY = your-anon-key (NOT service role)
  SUPABASE_SERVICE_ROLE_KEY     = your-service-role-key
  ANTHROPIC_API_KEY             = sk-ant-your-key

Also create frontend/.env.local for local dev with the same 4 variables.

---

## Supabase — run new schema

In Supabase SQL Editor, run the full contents of scripts/001_create_requests.sql
This drops and recreates the tables with:
- Atomic counter function (fixes race condition)
- Realtime enabled
- Student update policy (needed for revise/resubmit)

---

## Seed users — do once after deploy

Open browser console on your Vercel URL and run:
  fetch('/api/seed', {method:'POST'}).then(r=>r.json()).then(console.log)

Test accounts:
  Student:            b25cm1003@iitj.ac.in  / aditya
  Security Admin:     xyz@iitj.ac.in        / xyz
  Security Authority: abc@iitj.ac.in        / abc
  Academics Admin:    bbb@iitj.ac.in        / bbb
  Hostel Admin:       ddd@iitj.ac.in        / ddd
  General Admin:      b@iitj.ac.in          / b

---

## Demo flow for judges

1. Login as student (b25cm1003 / aditya) → submit a request
2. Open new tab → login as admin (bbb / bbb for academics)
3. See request appear in queue → Explore → Solve OR Escalate
4. Switch back to student tab → status updates live (no refresh needed)
5. If escalated: login as authority (aaa / aaa) → final approve
6. Student sees "Solved" notification with remarks
