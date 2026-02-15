"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Search, Database } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { ThreatAlert } from "@/lib/types/security"

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export default function ThreatsPage() {
  const [search, setSearch] = useState("")
  const [alerts, setAlerts] = useState<ThreatAlert[]>([])
  const [totalAlerts, setTotalAlerts] = useState(0)
  const [freshAlertIds, setFreshAlertIds] = useState<string[]>([])
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null)
  const [jinaInsights, setJinaInsights] = useState<
    Record<string, { loading?: boolean; error?: string; result?: unknown }>
  >({})
  const previousIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch("/api/dashboard/threats?limit=500", { cache: "no-store" })
      if (!res.ok || cancelled) return
      const json = (await res.json()) as { alerts?: ThreatAlert[]; total?: number }
      const nextAlerts = json.alerts ?? []
      const currentIds = new Set(nextAlerts.map((a) => a.id))
      const newIds = nextAlerts
        .filter((a) => !previousIdsRef.current.has(a.id))
        .map((a) => a.id)

      setAlerts(nextAlerts)
      setTotalAlerts(json.total ?? nextAlerts.length)
      if (newIds.length > 0) {
        setFreshAlertIds((prev) => [...new Set([...prev, ...newIds])])
        window.setTimeout(() => {
          setFreshAlertIds((prev) => prev.filter((id) => !newIds.includes(id)))
        }, 2000)
      }
      previousIdsRef.current = currentIds
    }

    load()
    const timer = window.setInterval(load, 10000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    if (!expandedAlertId) return
    const alert = alerts.find((a) => a.id === expandedAlertId)
    if (!alert) return
    if (jinaInsights[expandedAlertId]) return

    const command = alert.filePath || alert.description
    if (!command?.trim()) return

    setJinaInsights((prev) => ({
      ...prev,
      [expandedAlertId]: { loading: true },
    }))

    fetch(`/api/jina/insight?command=${encodeURIComponent(command)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const body = await res.json()
        if (!res.ok) {
          throw new Error(body?.error || "Jina request failed")
        }
        return body
      })
      .then((result) => {
        setJinaInsights((prev) => ({
          ...prev,
          [expandedAlertId]: { loading: false, result },
        }))
      })
      .catch((err: unknown) => {
        setJinaInsights((prev) => ({
          ...prev,
          [expandedAlertId]: {
            loading: false,
            error: err instanceof Error ? err.message : "Unknown Jina error",
          },
        }))
      })
  }, [expandedAlertId, alerts, jinaInsights])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const investigateId = params.get("investigate")
    if (!investigateId) return
    setSearch(investigateId)
    setExpandedAlertId(investigateId)
  }, [])

  const filtered = useMemo(() => {
    return alerts
      .filter((t) => {
        if (
          search &&
          !t.id.toLowerCase().includes(search.toLowerCase()) &&
          !t.description.toLowerCase().includes(search.toLowerCase()) &&
          !t.agentName.toLowerCase().includes(search.toLowerCase()) &&
          !t.threatType.toLowerCase().includes(search.toLowerCase())
        ) {
          return false
        }
        return true
      })
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
  }, [search, alerts])

  const commandRecurrence24h = useMemo(() => {
    const now = Date.now()
    const cutoff = now - 24 * 60 * 60 * 1000
    const counts = new Map<string, number>()
    for (const alert of alerts) {
      const ts = new Date(alert.timestamp).getTime()
      if (Number.isNaN(ts) || ts < cutoff) continue
      const signature = `${alert.agentId}::${(alert.filePath || alert.description).trim()}`
      counts.set(signature, (counts.get(signature) ?? 0) + 1)
    }
    return counts
  }, [alerts])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">Threat Alerts</h1>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-600 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <Database className="h-3.5 w-3.5" />
              Elasticsearch Live
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Malicious-only reflex log with Jina AI confidence.
          </p>
        </div>
      </div>

      <Card className="border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="text-base font-semibold">
              {search
                ? `${filtered.length} filtered (from ${totalAlerts} total malicious)`
                : `${totalAlerts} malicious alerts`}
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search alerts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-72 pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Time</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Command Recurrence (24h)</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((alert) => {
                const isExpanded = expandedAlertId === alert.id
                const signature = `${alert.agentId}::${(alert.filePath || alert.description).trim()}`
                const recurrenceCount = commandRecurrence24h.get(signature) ?? 0
                const insightState = jinaInsights[alert.id]
                const insight = insightState?.result as
                  | {
                      configured?: boolean
                      confidence?: number
                      label?: string
                      model?: string
                      reason?: string
                      message?: string
                      error?: string
                    }
                  | undefined

                return (
                  <>
                    <TableRow
                      key={alert.id}
                      className={cn(
                        "transition-all duration-200 hover:-translate-y-[1px] hover:bg-zinc-50 dark:hover:bg-zinc-800/30",
                        freshAlertIds.includes(alert.id) && "bg-yellow-100/50 dark:bg-yellow-500/10"
                      )}
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs">
                        {formatTime(alert.timestamp)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{alert.agentName}</TableCell>
                      <TableCell className="text-sm">{alert.threatType}</TableCell>
                      <TableCell>
                        <div className="flex min-w-[210px] items-center gap-2">
                          <span className="inline-flex rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground">
                            {recurrenceCount <= 1 ? "First seen" : `${recurrenceCount} runs`}
                          </span>
                          <TooltipProvider delayDuration={100}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="cursor-help text-xs text-muted-foreground underline decoration-dotted underline-offset-2">
                                  details
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[280px] border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
                                <p className="text-xs">
                                  Number of times this exact command signature ran on this host in the last 24 hours.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setExpandedAlertId((prev) => (prev === alert.id ? null : alert.id))
                          }
                        >
                          {isExpanded ? "Hide Details" : "Investigate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="bg-zinc-50/70 p-4 dark:bg-zinc-900/50">
                          <div className="grid gap-3 md:grid-cols-2">
                            <div className="space-y-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Alert Context
                              </p>
                              <p className="font-mono text-xs text-foreground">ID: {alert.id}</p>
                              <p className="font-mono text-xs text-foreground">
                                Host: {alert.agentName} ({alert.agentId})
                              </p>
                              <p className="font-mono text-xs text-foreground">
                                Time: {formatTime(alert.timestamp)}
                              </p>
                              <p className="font-mono text-xs text-foreground">
                                Command Recurrence (24h): {recurrenceCount <= 1 ? "First seen" : `${recurrenceCount} runs`}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Execution Trace
                              </p>
                              <p className="rounded-md border border-border bg-background p-2 font-mono text-xs text-foreground">
                                {alert.filePath || alert.description}
                              </p>
                              <div className="rounded-md border border-violet-400/25 bg-violet-500/5 p-2">
                                <p className="text-xs font-semibold text-violet-700 dark:text-violet-200">
                                  AI Analysis
                                </p>
                                {insightState?.loading && (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Analyzing command...
                                  </p>
                                )}
                                {insightState?.error && (
                                  <p className="mt-1 text-xs text-destructive">
                                    {insightState.error}
                                  </p>
                                )}
                                {!insightState?.loading && !insightState?.error && insight && (
                                  <div className="mt-1 space-y-1">
                                    {insight.configured === false ? (
                                      <p className="text-xs text-muted-foreground">
                                        {insight.message || "Jina not configured"}
                                      </p>
                                    ) : insight.error ? (
                                      <p className="text-xs text-destructive">
                                        {insight.error}
                                      </p>
                                    ) : (
                                      <>
                                        <p className="text-xs text-foreground">
                                          Label: <span className="font-mono">{insight.label ?? "N/A"}</span>
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          {insight.reason ?? "No additional reasoning."}
                                        </p>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                )
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No malicious alerts match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
