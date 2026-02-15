import { NextResponse } from "next/server"
import { getElasticClient } from "@/lib/server/elastic"
import { getServerEnv } from "@/lib/server/env"

export async function GET() {
  try {
    const elasticClient = getElasticClient()
    const serverEnv = getServerEnv()
    const [ping, info] = await Promise.all([
      elasticClient.ping(),
      elasticClient.info(),
    ])

    return NextResponse.json({
      ok: ping,
      cluster: info.cluster_name,
      version: info.version.number,
      index: serverEnv.PROCESS_INDEX,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown Elasticsearch error",
      },
      { status: 500 }
    )
  }
}
