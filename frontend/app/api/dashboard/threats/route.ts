import { NextRequest, NextResponse } from "next/server"
import { fetchThreatAlerts } from "@/lib/server/dashboard-data"

export async function GET(req: NextRequest) {
  try {
    const limitParam = req.nextUrl.searchParams.get("limit")
    const fromParam = req.nextUrl.searchParams.get("from")
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 50
    const from = fromParam ? Number.parseInt(fromParam, 10) : 0
    const { alerts, total } = await fetchThreatAlerts(limit, from)

    return NextResponse.json({
      alerts,
      count: alerts.length,
      total,
      source: "elasticsearch",
      fetchedAt: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch threats",
      },
      { status: 500 }
    )
  }
}
