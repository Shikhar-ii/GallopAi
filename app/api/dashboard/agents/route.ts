import { NextRequest, NextResponse } from "next/server"
import { fetchAgentSummaries } from "@/lib/server/dashboard-data"

export async function GET(req: NextRequest) {
  try {
    const limitParam = req.nextUrl.searchParams.get("limit")
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 100
    const data = await fetchAgentSummaries(limit)

    return NextResponse.json({
      ...data,
      source: "elasticsearch",
      fetchedAt: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch agent summaries",
      },
      { status: 500 }
    )
  }
}

