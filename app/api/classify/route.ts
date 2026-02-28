import { NextResponse } from "next/server"

const DEPARTMENTS = [
  "Academic", "Hostel", "Finance", "Examination", "Library",
  "IT Services", "Security", "Health Services", "Sports",
  "Placement Cell", "Administration", "General",
]

function fallbackClassify(text: string) {
  const lower = text.toLowerCase()
  if (/hostel|room|ac|mess|warden|maintenance|plumb|electric/.test(lower)) return { department: "Hostel", summary: text.slice(0, 60) }
  if (/fee|finance|payment|waiver|scholarship|refund|installment|dues/.test(lower)) return { department: "Finance", summary: text.slice(0, 60) }
  if (/exam|mark|result|hall.ticket|re-?eval|grade/.test(lower)) return { department: "Examination", summary: text.slice(0, 60) }
  if (/library|book|return|digital.resource|reading/.test(lower)) return { department: "Library", summary: text.slice(0, 60) }
  if (/wifi|internet|network|laptop|software|lab|email|lms|portal/.test(lower)) return { department: "IT Services", summary: text.slice(0, 60) }
  if (/security|lost|found|parking|id.card|gate.pass|safety/.test(lower)) return { department: "Security", summary: text.slice(0, 60) }
  if (/medical|health|doctor|hospital|ambulance|sick/.test(lower)) return { department: "Health Services", summary: text.slice(0, 60) }
  if (/sport|ground|gym|tournament|equipment|fitness/.test(lower)) return { department: "Sports", summary: text.slice(0, 60) }
  if (/placement|internship|company|interview|recruit/.test(lower)) return { department: "Placement Cell", summary: text.slice(0, 60) }
  if (/bonafide|certificate|transcript|enrollment|leave|course|semester|academic/.test(lower)) return { department: "Academic", summary: text.slice(0, 60) }
  return { department: "General", summary: text.slice(0, 60) }
}

export async function POST(req: Request) {
  try {
    const { text } = await req.json()
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Missing request text" }, { status: 400 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json(fallbackClassify(text))
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 150,
        messages: [{
          role: "user",
          content: `Classify this student campus request. Respond ONLY with valid JSON, no markdown, no explanation.

Departments: Academic, Hostel, Finance, Examination, Library, IT Services, Security, Health Services, Sports, Placement Cell, Administration, General

Student request: "${text}"

JSON: {"department":"<one of the departments above>","summary":"<one line, max 12 words>"}`,
        }],
      }),
    })

    if (!response.ok) return NextResponse.json(fallbackClassify(text))

    const data = await response.json()
    const raw = data.content?.[0]?.text?.trim()
    if (!raw) return NextResponse.json(fallbackClassify(text))

    const parsed = JSON.parse(raw)
    if (!DEPARTMENTS.includes(parsed.department)) parsed.department = "General"

    return NextResponse.json({
      department: parsed.department,
      summary: parsed.summary || text.slice(0, 60),
    })
  } catch {
    return NextResponse.json(fallbackClassify(""))
  }
}
