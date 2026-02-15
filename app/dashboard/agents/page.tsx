"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { AgentCard } from "@/components/dashboard/agent-card"
import { GlowButton } from "@/components/ui/glow-button"
import { Download, Server } from "lucide-react"
import type { AgentSummary, ThreatAlert } from "@/lib/types/security"

export default function AgentsPage() {
  const [alerts, setAlerts] = useState<ThreatAlert[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch("/api/dashboard/threats?limit=500", { cache: "no-store" })
      if (!res.ok || cancelled) return
      const json = (await res.json()) as { alerts?: ThreatAlert[] }
      if (!cancelled) setAlerts(json.alerts ?? [])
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
          lastSeen: alert.timestamp,
          status: "offline",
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

    return [...map.values()].sort((a, b) => b.threatCount - a.threatCount)
  }, [alerts])

  const online = agents.filter((a) => a.status === "online").length
  const offline = agents.filter((a) => a.status === "offline").length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agents</h1>
          <p className="text-sm text-muted-foreground">
            {agents.length} agents seen in malicious telemetry &middot;{" "}
            <span className="text-success">{online} online</span> &middot;{" "}
            <span className="text-muted-foreground">{offline} offline</span>
          </p>
        </div>
        <GlowButton asChild>
          <Link href="/dashboard/download">
            <Download className="h-4 w-4" />
            Install New Agent
          </Link>
        </GlowButton>
      </div>

      {agents.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border py-16">
          <Server className="h-12 w-12 text-muted-foreground" />
          <div className="text-center">
            <p className="text-lg font-medium text-foreground">
              No malicious agent events yet
            </p>
            <p className="text-sm text-muted-foreground">
              Once malicious process starts are detected, agents will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </div>
  )
}

