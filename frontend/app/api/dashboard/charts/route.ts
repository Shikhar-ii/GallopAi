import { NextRequest, NextResponse } from "next/server"
import {
  fetchThreatsByCategory,
  fetchThreatsOverTime,
} from "@/lib/server/dashboard-data"

export async function GET(req: NextRequest) {
  try {
    const daysParam = req.nextUrl.searchParams.get("days")
    const hoursParam = req.nextUrl.searchParams.get("hours")
    const days = daysParam ? Number.parseInt(daysParam, 10) : 7
    const hours = hoursParam ? Number.parseInt(hoursParam, 10) : undefined

    const [overTime, byCategory] = await Promise.all([
      fetchThreatsOverTime(days, hours),
      fetchThreatsByCategory(5),
    ])

    return NextResponse.json({
      overTime,
      byCategory,
      source: "elasticsearch",
      fetchedAt: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch chart data",
      },
      { status: 500 }
    )
  }
}
