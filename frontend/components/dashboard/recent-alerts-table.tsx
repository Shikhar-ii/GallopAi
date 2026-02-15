"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowUpRight } from "lucide-react"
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

export function RecentAlertsTable() {
  const [recent, setRecent] = useState<ThreatAlert[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch("/api/dashboard/threats?limit=5", { cache: "no-store" })
      if (!res.ok) return
      const json = (await res.json()) as { alerts?: ThreatAlert[] }
      if (!cancelled) setRecent(json.alerts ?? [])
    }

    load()
    const timer = window.setInterval(load, 10000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <Card className="border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Recent Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Time</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.map((alert) => (
              <TableRow
                key={alert.id}
                className="transition-all duration-200 hover:-translate-y-[2px] hover:bg-zinc-100/70 dark:hover:bg-muted/30"
              >
                <TableCell className="whitespace-nowrap font-mono text-xs">
                  {formatTime(alert.timestamp)}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {alert.agentName}
                </TableCell>
                <TableCell className="text-sm">{alert.threatType}</TableCell>
                <TableCell>
                  <Button
                    asChild
                    size="sm"
                    className="bg-blue-600/90 text-white transition-all hover:bg-blue-500 hover:shadow-[0_0_16px_rgba(59,130,246,0.45)]"
                  >
                    <Link href={`/dashboard/threats?investigate=${encodeURIComponent(alert.id)}`}>
                      Investigate
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
