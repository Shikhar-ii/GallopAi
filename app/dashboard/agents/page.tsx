"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AgentCard } from "@/components/dashboard/agent-card"
import { GlowButton } from "@/components/ui/glow-button"
import { Download, Server } from "lucide-react"
import type { AgentSummary } from "@/lib/types/security"

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentSummary[]>([])
  const [totalEvents, setTotalEvents] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch("/api/dashboard/agents?limit=200", { cache: "no-store" })
      if (!res.ok || cancelled) return
      const json = (await res.json()) as {
        agents?: AgentSummary[]
        totalEvents?: number
      }
      if (!cancelled) {
        setAgents(json.agents ?? [])
        setTotalEvents(json.totalEvents ?? 0)
      }
    }

    load()
    const timer = window.setInterval(load, 15000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  const sortedAgents = [...agents].sort((a, b) => b.threatCount - a.threatCount)

  const online = sortedAgents.filter((a) => a.status === "online").length
  const offline = sortedAgents.filter((a) => a.status === "offline").length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agents</h1>
          <p className="text-sm text-muted-foreground">
            {sortedAgents.length} agents seen in malicious telemetry &middot;{" "}
            <span className="text-muted-foreground">{totalEvents} malicious events</span> &middot;{" "}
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

      {sortedAgents.length === 0 ? (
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
          {sortedAgents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </div>
  )
}
