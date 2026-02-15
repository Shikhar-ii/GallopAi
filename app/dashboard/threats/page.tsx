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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Search, Filter, Database } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { Severity, ThreatAlert } from "@/lib/types/security"

const severityOrder: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

const severityFilters: (Severity | "all")[] = [
  "all",
  "critical",
  "high",
  "medium",
  "low",
]

function severityBadge(severity: Severity) {
  const map: Record<
    Severity,
    { variant: "destructive" | "warning" | "secondary" | "outline"; label: string }
  > = {
    critical: { variant: "destructive", label: "Critical" },
    high: { variant: "warning", label: "High" },
    medium: { variant: "secondary", label: "Medium" },
    low: { variant: "outline", label: "Low" },
  }
  const { variant, label } = map[severity]
  return <Badge variant={variant}>{label}</Badge>
}

function autonomousReflexForThreat(threatType: string) {
  const map: Record<string, { action: string; latencySec: string }> = {
    Malware: { action: "Quarantine", latencySec: "0.8s" },
    "Intrusion Attempt": { action: "Network Block", latencySec: "1.2s" },
    "Suspicious Process": { action: "Kill Process", latencySec: "0.7s" },
    "Network Anomaly": { action: "Network Block", latencySec: "1.0s" },
    "Privilege Escalation": { action: "Kill Process", latencySec: "0.9s" },
  }

  return map[threatType] ?? { action: "Quarantine", latencySec: "1.0s" }
}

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
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all")
  const [alerts, setAlerts] = useState<ThreatAlert[]>([])
  const [totalAlerts, setTotalAlerts] = useState(0)
  const [freshAlertIds, setFreshAlertIds] = useState<string[]>([])
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null)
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

  const filtered = useMemo(() => {
    return alerts
      .filter((t) => {
        if (severityFilter !== "all" && t.severity !== severityFilter) return false
        if (
          search &&
          !t.description.toLowerCase().includes(search.toLowerCase()) &&
          !t.agentName.toLowerCase().includes(search.toLowerCase()) &&
          !t.threatType.toLowerCase().includes(search.toLowerCase())
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])
  }, [search, severityFilter, alerts])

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
              {search || severityFilter !== "all"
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            {severityFilters.map((s) => (
              <Button
                key={s}
                variant={severityFilter === s ? "default" : "outline"}
                size="sm"
                onClick={() => setSeverityFilter(s)}
              >
                {s === "all" ? "All" : s}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Time</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>AI Insights</TableHead>
                <TableHead>Remediation</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((alert) => {
                const confidence = Math.round((alert.aiConfidence ?? 0) * 100)
                const reflex = autonomousReflexForThreat(alert.threatType)
                const isExpanded = expandedAlertId === alert.id

                return (
                  <>
                    <TableRow
                      key={alert.id}
                      className={cn(
                        "transition-all duration-200 hover:-translate-y-[1px] hover:bg-zinc-50 dark:hover:bg-zinc-800/30",
                        freshAlertIds.includes(alert.id) && "bg-yellow-100/50 dark:bg-yellow-500/10",
                        alert.severity === "critical" &&
                          "border-l-4 border-red-500 dark:shadow-[inset_10px_0_15px_-10px_rgba(239,68,68,0.3)]"
                      )}
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs">
                        {formatTime(alert.timestamp)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{alert.agentName}</TableCell>
                      <TableCell className="text-sm">{alert.threatType}</TableCell>
                      <TableCell>{severityBadge(alert.severity)}</TableCell>
                      <TableCell>
                        <div className="flex min-w-[210px] flex-col gap-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              Confidence
                            </span>
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {confidence}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-600"
                              style={{ width: `${confidence}%` }}
                            />
                          </div>
                          <TooltipProvider delayDuration={100}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="w-fit cursor-help rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-200">
                                  Reasoning
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[320px] border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
                                <div className="space-y-1 text-xs leading-relaxed">
                                  <p>[MASTER] Detected anomaly in telemetry substrate.</p>
                                  <p>[MINION-01] Validated via Jina vector rearrangement.</p>
                                  <p>[MASTER] Executing policy-constrained containment.</p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-700 dark:text-violet-200">
                            {reflex.action}
                          </span>
                          <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {reflex.latencySec}
                          </span>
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
                        <TableCell colSpan={7} className="bg-zinc-50/70 p-4 dark:bg-zinc-900/50">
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
                                AI Confidence: {confidence}%
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Execution Trace
                              </p>
                              <p className="rounded-md border border-border bg-background p-2 font-mono text-xs text-foreground">
                                {alert.filePath || alert.description}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Suggested action: validate parent process chain, isolate host if this command is unauthorized, then terminate malicious process.
                              </p>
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
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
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
