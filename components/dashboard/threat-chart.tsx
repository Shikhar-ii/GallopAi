"use client"

import { useEffect, useState } from "react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ThreatOverTimeData } from "@/lib/types/security"

function ThreatTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value?: number }>
  label?: string
}) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-lg border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs text-zinc-100 shadow-lg">
      <p className="mb-1 text-zinc-300">{label}</p>
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-red-500" />
        <span>Malicious Detections: {payload[0]?.value ?? 0}</span>
      </div>
    </div>
  )
}

export function ThreatChart() {
  const [data, setData] = useState<ThreatOverTimeData[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch("/api/dashboard/charts?hours=24", { cache: "no-store" })
      if (!res.ok) return
      const json = (await res.json()) as { overTime?: ThreatOverTimeData[] }
      if (!cancelled) setData(json.overTime ?? [])
    }

    load()
    const timer = window.setInterval(load, 15000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <Card className="border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Malicious Detections (Last 24h)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="malicious" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<ThreatTooltip />} />
              <Area
                type="monotone"
                dataKey="threats"
                stroke="#ef4444"
                fill="url(#malicious)"
                strokeWidth={2}
                name="Malicious"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
