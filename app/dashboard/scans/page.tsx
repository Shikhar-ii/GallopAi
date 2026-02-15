"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ShieldCheck, Siren } from "lucide-react"
import type { ThreatAlert } from "@/lib/types/security"

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function ScansPage() {
  const [alerts, setAlerts] = useState<ThreatAlert[]>([])
  const [totalEvents, setTotalEvents] = useState(0)
  const [todayTotal, setTodayTotal] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const [threatsRes, overviewRes] = await Promise.all([
        fetch("/api/dashboard/threats?limit=500", { cache: "no-store" }),
        fetch("/api/dashboard/overview", { cache: "no-store" }),
      ])
      if (!threatsRes.ok || !overviewRes.ok || cancelled) return

      const threatsJson = (await threatsRes.json()) as { alerts?: ThreatAlert[]; total?: number }
      const overviewJson = (await overviewRes.json()) as { scansToday?: number }

      if (!cancelled) {
        setAlerts(threatsJson.alerts ?? [])
        setTotalEvents(threatsJson.total ?? (threatsJson.alerts?.length ?? 0))
        setTodayTotal(overviewJson.scansToday ?? 0)
      }
    }

    load()
    const timer = window.setInterval(load, 20000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  const stats = useMemo(() => {
    const agentsImpacted = new Set(alerts.map((a) => a.agentId)).size

    return { agentsImpacted }
  }, [alerts])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Protection History</h1>
        <p className="text-sm text-muted-foreground">
          Malicious-only event timeline from Elasticsearch process-start telemetry.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/50 bg-card/80">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
              <ShieldCheck className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Malicious Events</p>
              <p className="text-2xl font-bold text-foreground">
                {totalEvents}
              </p>
              <p className="text-xs text-muted-foreground">
                30-day process-start detections
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/80">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-warning/10">
              <Siren className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Impacted Agents</p>
              <p className="text-2xl font-bold text-foreground">
                {stats.agentsImpacted}
              </p>
              <p className="text-xs text-muted-foreground">
                hosts with malicious process events
              </p>
            </div>
          </CardContent>
        </Card>

      </div>

      <Card className="border-border/50 bg-card/80">
        <CardHeader>
          <CardTitle className="text-base">Malicious Event Log</CardTitle>
          <CardDescription>
            {totalEvents} events recorded. {todayTotal} detected today.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Event ID</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Command</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((alert) => (
                <TableRow key={alert.id}>
                  <TableCell className="font-mono text-xs">{alert.id}</TableCell>
                  <TableCell className="font-mono text-xs">{alert.agentName}</TableCell>
                  <TableCell className="font-mono text-xs">{formatTime(alert.timestamp)}</TableCell>
                  <TableCell className="text-sm">{alert.threatType}</TableCell>
                  <TableCell className="max-w-[480px] truncate font-mono text-xs text-muted-foreground">
                    {alert.filePath || alert.description}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
