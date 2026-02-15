import "server-only"
import type { estypes } from "@elastic/elasticsearch"
import type {
  ThreatAlert,
  ThreatCategoryData,
  ThreatOverTimeData,
  Severity,
} from "@/lib/types/security"
import { getElasticClient } from "@/lib/server/elastic"
import { getServerEnv } from "@/lib/server/env"

type UnknownRecord = Record<string, unknown>

function getAtPath(source: UnknownRecord, path: string): unknown {
  const parts = path.split(".")
  let current: unknown = source

  for (const part of parts) {
    if (!current || typeof current !== "object") return undefined
    current = (current as Record<string, unknown>)[part]
  }

  return current
}

function firstDefined(source: UnknownRecord, candidates: string[]): unknown {
  for (const path of candidates) {
    const value = getAtPath(source, path)
    if (value !== undefined && value !== null && value !== "") return value
  }
  return undefined
}

function normalizeSeverity(value: unknown): Severity {
  if (typeof value === "number") {
    if (value >= 8) return "critical"
    if (value >= 6) return "high"
    if (value >= 4) return "medium"
    return "low"
  }

  const text = String(value ?? "").toLowerCase()
  if (text.includes("critical") || text === "sev1") return "critical"
  if (text.includes("high") || text === "sev2" || text === "error") return "high"
  if (text.includes("medium") || text === "sev3" || text === "warning") return "medium"
  return "low"
}

function normalizeConfidence(value: unknown): number {
  const asNumber =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value)
        : Number.NaN

  if (Number.isNaN(asNumber)) return 0
  if (asNumber > 1) return Math.max(0, Math.min(1, asNumber / 100))
  return Math.max(0, Math.min(1, asNumber))
}

function severityFromAiConfidence(confidence: number): Severity {
  if (confidence >= 0.9) return "critical"
  if (confidence >= 0.75) return "high"
  if (confidence >= 0.55) return "medium"
  return "low"
}

function normalizeStatus(value: unknown): ThreatAlert["status"] {
  const text = String(value ?? "").toLowerCase()
  if (text.includes("resolv") || text === "closed" || text === "success") return "resolved"
  if (text.includes("investig")) return "investigating"
  return "active"
}

function normalizeTimestamp(value: unknown): string {
  if (typeof value === "string" && value.length > 0) return value
  return new Date().toISOString()
}

function normalizeThreatType(value: unknown): string {
  const parsed = String(value ?? "").trim()
  if (!parsed) return "Unknown Threat"
  return parsed
}

function normalizeCategory(value: unknown): string {
  if (Array.isArray(value)) {
    const first = value[0]
    if (typeof first === "string" && first.trim()) return first
  }
  return normalizeThreatType(value)
}

function dayLabelFromBucket(keyAsString: string): string {
  const date = new Date(keyAsString)
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function hourLabelFromBucket(keyAsString: string): string {
  const date = new Date(keyAsString)
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

const maliciousFilterQuery = {
  bool: {
    filter: [
      {
        range: {
          "@timestamp": {
            gte: "now-30d",
          },
        },
      },
      {
        bool: {
          should: [
            { term: { "ai.malicious": true } },
            { term: { "ai.label.keyword": "MALICIOUS" } },
          ],
          minimum_should_match: 1,
        },
      },
    ],
  },
} as const

export async function fetchThreatAlerts(limit = 50, from = 0): Promise<{ alerts: ThreatAlert[]; total: number }> {
  const elasticClient = getElasticClient()
  const env = getServerEnv()
  const size = Math.max(1, Math.min(limit, 1000))
  const safeFrom = Math.max(0, from)

  const result = await elasticClient.search({
    index: env.PROCESS_INDEX,
    size,
    from: safeFrom,
    track_total_hits: true,
    sort: [
      {
        "@timestamp": {
          order: "desc",
          unmapped_type: "date",
        },
      },
    ],
    query: maliciousFilterQuery,
  })

  const alerts = result.hits.hits.map((hit, index) => {
    const source = (hit._source ?? {}) as UnknownRecord
    const processName = String(firstDefined(source, ["process.name"]) ?? "process")
    const commandLine = String(
      firstDefined(source, ["process.command_line", "message"]) ?? "Unknown command"
    )
    const aiConfidence = normalizeConfidence(firstDefined(source, ["ai.confidence"]))
    const aiLabel = String(firstDefined(source, ["ai.label"]) ?? "").toUpperCase()
    const aiModelId = String(firstDefined(source, ["ai.model_id"]) ?? "")

    const threatType = normalizeThreatType(
      firstDefined(source, [
        "threatType",
        "event.action",
        "event.category",
      ])
    )

    const timestamp = normalizeTimestamp(firstDefined(source, ["@timestamp"]))

    const agentName = String(
      firstDefined(source, ["host.name", "host.hostname", "host.id"]) ?? "unknown-host"
    )

    const agentId = String(firstDefined(source, ["host.id"]) ?? `AGT-${index + 1}`)

    const severity = aiConfidence
      ? severityFromAiConfidence(aiConfidence)
      : normalizeSeverity(firstDefined(source, ["severity", "event.severity", "log.level"]))

    const description = `${processName} started: ${commandLine}`

    const status = normalizeStatus(
      firstDefined(source, ["status", "event.outcome", "threat.status"]) ??
        (aiLabel === "BENIGN" ? "resolved" : "active")
    )

    const sourceIpValue = firstDefined(source, ["source.ip", "client.ip"])
    const remediationActionValue = firstDefined(source, [
      "remediation.action",
      "response.action",
      "action.taken",
      "orchestration.action",
    ])
    const remediationDurationValue = firstDefined(source, [
      "remediation.duration_ms",
      "response.duration_ms",
      "response.latency_ms",
      "orchestration.duration_ms",
    ])
    const remediationDurationMsRaw =
      typeof remediationDurationValue === "number"
        ? remediationDurationValue
        : typeof remediationDurationValue === "string"
          ? Number.parseFloat(remediationDurationValue)
          : Number.NaN

    return {
      id: String(hit._id ?? `THR-${String(index + 1).padStart(3, "0")}`),
      timestamp,
      agentName,
      agentId,
      threatType:
        threatType.toLowerCase() === "start"
          ? "Suspicious Process Start"
          : normalizeCategory(threatType),
      severity,
      aiConfidence,
      aiLabel: aiLabel || undefined,
      aiModelId: aiModelId || undefined,
      description,
      status,
      remediationAction:
        remediationActionValue !== undefined
          ? String(remediationActionValue)
          : undefined,
      remediationDurationMs: Number.isFinite(remediationDurationMsRaw)
        ? remediationDurationMsRaw
        : undefined,
      sourceIp: sourceIpValue !== undefined ? String(sourceIpValue) : undefined,
      filePath: commandLine,
    } satisfies ThreatAlert
  })

  const total =
    typeof result.hits.total === "number"
      ? result.hits.total
      : Number(result.hits.total?.value ?? alerts.length)

  return { alerts, total }
}

export async function fetchThreatsOverTime(days = 7, hours?: number): Promise<ThreatOverTimeData[]> {
  const elasticClient = getElasticClient()
  const env = getServerEnv()
  const useHourly = typeof hours === "number" && hours > 0
  const gte = useHourly ? `now-${hours}h/h` : `now-${days}d/d`
  const interval = useHourly ? "hour" : "day"
  const maxBound = useHourly ? "now/h" : "now/d"
  const response = await elasticClient.search({
    index: env.PROCESS_INDEX,
    size: 0,
    query: {
      range: {
        "@timestamp": {
          gte,
          lte: "now",
        },
      },
    },
    aggs: {
      by_day: {
        date_histogram: {
          field: "@timestamp",
          calendar_interval: interval,
          min_doc_count: 0,
          extended_bounds: {
            min: gte,
            max: maxBound,
          },
        },
        aggs: {
          malicious: {
            filter: {
              bool: {
                should: [
                  { term: { "ai.malicious": true } },
                  { term: { "ai.label.keyword": "MALICIOUS" } },
                ],
                minimum_should_match: 1,
              },
            },
          },
        },
      },
    },
  })

  const buckets =
    ((response.aggregations?.by_day as estypes.AggregationsDateHistogramAggregate)
      ?.buckets as estypes.AggregationsDateHistogramBucket[]) ?? []

  return buckets.map((bucket) => {
    const threatCount = Number(
      (
        bucket.malicious as estypes.AggregationsSingleBucketAggregate | undefined
      )?.doc_count ?? 0
    )
    return {
      date: useHourly
        ? hourLabelFromBucket(String(bucket.key_as_string ?? ""))
        : dayLabelFromBucket(String(bucket.key_as_string ?? "")),
      threats: threatCount,
    }
  })
}

export async function fetchThreatsByCategory(
  size = 5
): Promise<ThreatCategoryData[]> {
  const elasticClient = getElasticClient()
  const env = getServerEnv()
  const response = await elasticClient.search({
    index: env.PROCESS_INDEX,
    size: 0,
    query: {
      ...maliciousFilterQuery,
    },
    aggs: {
      process_names: {
        terms: {
          field: "process.name.keyword",
          size,
        },
      },
      event_categories: {
        terms: {
          field: "event.category.keyword",
          size,
        },
      },
    },
  })

  const processBuckets =
    ((response.aggregations?.process_names as estypes.AggregationsStringTermsAggregate)
      ?.buckets as estypes.AggregationsStringTermsBucket[]) ?? []
  const eventBuckets =
    ((response.aggregations?.event_categories as estypes.AggregationsStringTermsAggregate)
      ?.buckets as estypes.AggregationsStringTermsBucket[]) ?? []
  const buckets = processBuckets.length > 0 ? processBuckets : eventBuckets

  if (buckets.length === 0) {
    return [
      { category: "Unknown", count: 0 },
    ]
  }

  return buckets.map((bucket) => ({
    category: normalizeCategory(bucket.key),
    count: Number(bucket.doc_count ?? 0),
  }))
}

export async function fetchOverviewStats() {
  const elasticClient = getElasticClient()
  const env = getServerEnv()
  const response = await elasticClient.search({
    index: env.PROCESS_INDEX,
    size: 0,
    track_total_hits: true,
    query: maliciousFilterQuery,
    aggs: {
      total_agents: {
        cardinality: { field: "host.id.keyword" },
      },
      today_events: {
        filter: {
          range: {
            "@timestamp": {
              gte: "now/d",
              lte: "now",
            },
          },
        },
      },
      online_agents: {
        filter: {
          range: {
            "@timestamp": {
              gte: "now-5m",
              lte: "now",
            },
          },
        },
        aggs: {
          unique_hosts: {
            cardinality: { field: "host.id.keyword" },
          },
        },
      },
    },
  })

  const totalAgents = Number(
    (response.aggregations?.total_agents as estypes.AggregationsCardinalityAggregate | undefined)
      ?.value ?? 0
  )
  const scansToday = Number(
    (response.aggregations?.today_events as estypes.AggregationsSingleBucketAggregate | undefined)
      ?.doc_count ?? 0
  )
  const onlineAgents = Number(
    (
      (response.aggregations?.online_agents as estypes.AggregationsSingleBucketAggregate | undefined)
        ?.unique_hosts as estypes.AggregationsCardinalityAggregate | undefined
    )?.value ?? 0
  )
  const activeThreats =
    typeof response.hits.total === "number"
      ? response.hits.total
      : Number(response.hits.total?.value ?? 0)
  const volumePenalty = Math.min(80, scansToday * 3)
  const backlogPenalty = Math.min(15, Math.round(Math.log10(activeThreats + 1) * 8))
  const confidencePenalty = 0
  const healthScore = Math.max(5, 100 - volumePenalty - backlogPenalty - confidencePenalty)

  return {
    totalAgents,
    onlineAgents,
    activeThreats,
    scansToday,
    healthScore,
  }
}

export async function fetchAgentSummaries(limit = 100) {
  const elasticClient = getElasticClient()
  const env = getServerEnv()
  const size = Math.max(1, Math.min(limit, 1000))

  const response = await elasticClient.search({
    index: env.PROCESS_INDEX,
    size: 0,
    track_total_hits: true,
    query: maliciousFilterQuery,
    aggs: {
      by_agent: {
        terms: {
          field: "host.id.keyword",
          size,
        },
        aggs: {
          last_seen: {
            max: {
              field: "@timestamp",
            },
          },
        },
      },
    },
  })

  const buckets =
    ((response.aggregations?.by_agent as estypes.AggregationsStringTermsAggregate)
      ?.buckets as estypes.AggregationsStringTermsBucket[]) ?? []

  const now = Date.now()
  const agents = buckets.map((bucket) => {
    const lastSeenValue = Number(
      (bucket.last_seen as estypes.AggregationsMaxAggregate | undefined)?.value ?? 0
    )
    const lastSeenIso = Number.isFinite(lastSeenValue) && lastSeenValue > 0
      ? new Date(lastSeenValue).toISOString()
      : new Date().toISOString()
    const ageMs = now - new Date(lastSeenIso).getTime()

    return {
      id: String(bucket.key),
      hostname: String(bucket.key),
      status: ageMs <= 5 * 60 * 1000 ? "online" : "offline",
      lastSeen: lastSeenIso,
      threatCount: Number(bucket.doc_count ?? 0),
    }
  })

  const totalEvents =
    typeof response.hits.total === "number"
      ? response.hits.total
      : Number(response.hits.total?.value ?? 0)

  return {
    agents,
    totalEvents,
    totalAgents: agents.length,
  }
}
