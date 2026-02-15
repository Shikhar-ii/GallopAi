"use client"

import { useEffect, useMemo, useState } from "react"
import { Server, ScanSearch, Database } from "lucide-react"
import { StatCard } from "@/components/dashboard/stat-card"
import { ActiveThreatsCard } from "@/components/dashboard/active-threats-card"
import { HealthScoreGaugeCard } from "@/components/dashboard/health-score-gauge-card"
import { ThreatChart } from "@/components/dashboard/threat-chart"
import { ThreatBreakdownChart } from "@/components/dashboard/threat-breakdown-chart"
import { RecentAlertsTable } from "@/components/dashboard/recent-alerts-table"
import { AgentCard } from "@/components/dashboard/agent-card"
import type { AgentSummary, OverviewStats, ThreatAlert } from "@/lib/types/security"

const EMPTY_OVERVIEW: OverviewStats = {
  totalAgents: 0,
  onlineAgents: 0,
  activeThreats: 0,
  scansToday: 0,
  healthScore: 100,
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<OverviewStats>(EMPTY_OVERVIEW)
  const [alerts, setAlerts] = useState<ThreatAlert[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const [overviewRes, alertsRes] = await Promise.all([
        fetch("/api/dashboard/overview", { cache: "no-store" }),
        fetch("/api/dashboard/threats?limit=200", { cache: "no-store" }),
      ])

      if (!overviewRes.ok || !alertsRes.ok || cancelled) return

      const overviewJson = (await overviewRes.json()) as OverviewStats
      const alertsJson = (await alertsRes.json()) as { alerts?: ThreatAlert[] }

      if (!cancelled) {
        setOverview({
          totalAgents: overviewJson.totalAgents ?? 0,
          onlineAgents: overviewJson.onlineAgents ?? 0,
          activeThreats: overviewJson.activeThreats ?? 0,
          scansToday: overviewJson.scansToday ?? 0,
          healthScore: overviewJson.healthScore ?? 100,
        })
        setAlerts(alertsJson.alerts ?? [])
      }
    }

    load()
    const timer = window.setInterval(load, 15000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  const agents = useMemo<AgentSummary[]>(() => {
    const map = new Map<string, AgentSummary>()
    for (const alert of alerts) {
      const existing = map.get(alert.agentId)
      if (!existing) {
        map.set(alert.agentId, {
          id: alert.agentId,
          hostname: alert.agentName,
          status: "offline",
          lastSeen: alert.timestamp,
          threatCount: 1,
        })
        continue
      }

      existing.threatCount += 1
      if (new Date(alert.timestamp).getTime() > new Date(existing.lastSeen).getTime()) {
        existing.lastSeen = alert.timestamp
      }
    }

    const now = Date.now()
    for (const agent of map.values()) {
      const age = now - new Date(agent.lastSeen).getTime()
      agent.status = age <= 5 * 60 * 1000 ? "online" : "offline"
    }

    return [...map.values()]
      .sort((a, b) => b.threatCount - a.threatCount)
      .slice(0, 6)
  }, [alerts])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">Security Overview</h1>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <Database className="h-3.5 w-3.5" />
            Elasticsearch Live
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Real-time malicious telemetry across your infrastructure.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Agents"
          value={overview.totalAgents}
          subtitle={`${overview.onlineAgents} online`}
          icon={Server}
          iconColor="text-primary"
        />
        <ActiveThreatsCard count={overview.activeThreats} />
        <StatCard
          title="Detections Today"
          value={overview.scansToday}
          subtitle="Malicious events"
          icon={ScanSearch}
          iconColor="text-warning"
        />
        <HealthScoreGaugeCard score={overview.healthScore} trend={0} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ThreatChart />
        <ThreatBreakdownChart />
      </div>

      <RecentAlertsTable />

      <div>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Agent Status
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      </div>
    </div>
  )
}

