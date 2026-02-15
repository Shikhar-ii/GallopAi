import { NextRequest, NextResponse } from "next/server"
import { analyzeCommandWithJina } from "@/lib/server/jina"

export async function GET(req: NextRequest) {
  try {
    const command = req.nextUrl.searchParams.get("command")
    if (!command || !command.trim()) {
      return NextResponse.json(
        { error: "Missing command query parameter" },
        { status: 400 }
      )
    }

    const insight = await analyzeCommandWithJina(command)
    return NextResponse.json(insight)
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to analyze with Jina",
      },
      { status: 500 }
    )
  }
}

