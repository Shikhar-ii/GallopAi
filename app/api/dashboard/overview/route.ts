import { NextResponse } from "next/server"
import { fetchOverviewStats } from "@/lib/server/dashboard-data"

export async function GET() {
  try {
    const stats = await fetchOverviewStats()
    return NextResponse.json({
      ...stats,
      source: "elasticsearch",
      fetchedAt: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch overview stats",
      },
      { status: 500 }
    )
  }
}

