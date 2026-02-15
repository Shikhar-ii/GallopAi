import { NextRequest, NextResponse } from "next/server"
import { analyzeCommandWithJina } from "@/lib/server/jina"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const revalidate = 0

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders })
}

export async function GET(req: NextRequest) {
  try {
    const command = req.nextUrl.searchParams.get("command")
    if (!command || !command.trim()) {
      return NextResponse.json(
        { error: "Missing command query parameter" },
        { status: 400, headers: corsHeaders }
      )
    }

    const insight = await analyzeCommandWithJina(command)
    return NextResponse.json(insight, { headers: corsHeaders })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to analyze with Jina",
      },
      { status: 500, headers: corsHeaders }
    )
  }
}
