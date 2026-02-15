"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Binary,
  Download,
  Terminal,
  Loader2,
  CheckCircle2,
  Brain,
} from "lucide-react"
import { motion } from "framer-motion"
import { ContainerScroll } from "@/components/ui/container-scroll-animation"
import { Button } from "@/components/ui/button"

const INSTALL_CMD = "curl -sSL https://get.gallop.sh | sh"

function DashboardPreview() {
  return (
    <div className="relative h-full w-full bg-gradient-to-b from-zinc-950 to-zinc-900 p-4 md:p-6">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
        }}
      />

      <div className="relative flex h-full flex-col gap-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <p className="text-[11px] text-zinc-400">Total Agents</p>
            <p className="mt-1 text-lg font-semibold text-zinc-100">5</p>
            <p className="text-[10px] text-primary">4 online</p>
          </div>
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 backdrop-blur-md">
            <p className="text-[11px] text-zinc-300">Active Threats</p>
            <p className="mt-1 text-lg font-semibold text-red-300">4</p>
            <p className="text-[10px] text-red-200">Requires attention</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <p className="text-[11px] text-zinc-400">Scans Today</p>
            <p className="mt-1 text-lg font-semibold text-zinc-100">10</p>
            <p className="text-[10px] text-zinc-400">Across all agents</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <p className="text-[11px] text-zinc-400">Health Score</p>
            <p className="mt-1 text-lg font-semibold text-amber-300">72%</p>
            <p className="text-[10px] text-primary">+2% from last hour</p>
          </div>
        </div>

        <div className="grid h-full gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md md:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-200">Threats Over Time</p>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  Detected
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  Resolved
                </span>
              </div>
            </div>

            <div className="h-[75%] rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="flex h-full items-end gap-2">
                {[22, 38, 26, 49, 43, 58, 51, 66, 61, 73].map((h, i) => (
                  <div key={i} className="relative flex h-full w-full items-end gap-1">
                    <div
                      className="w-1/2 rounded-sm bg-gradient-to-t from-red-500/70 to-red-400/90"
                      style={{ height: `${h}%` }}
                    />
                    <div
                      className="w-1/2 rounded-sm bg-gradient-to-t from-primary/70 to-primary"
                      style={{ height: `${Math.max(15, h - 14)}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
            <p className="text-sm font-medium text-zinc-200">Recent Alerts</p>
            <div className="mt-3 space-y-2">
              {[
                ["11:24", "prod-web-01", "Critical"],
                ["11:17", "db-server-03", "Warning"],
                ["10:58", "prod-web-02", "Info"],
              ].map((row, i) => (
                <div key={i} className="rounded-lg border border-white/10 bg-black/20 p-2">
                  <p className="text-[11px] text-zinc-400">{row[0]} • {row[1]}</p>
                  <p className="text-xs text-zinc-200">{row[2]} alert</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function AgentSetupStepper() {
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setConnected(true), 2200)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <section className="px-4 pb-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">3-Step Setup</h2>
          <p className="mt-3 text-muted-foreground">Deploy your Linux agent and stream detections to Gallop in minutes.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-zinc-300/90 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
              <Binary className="h-5 w-5 text-primary" />
            </div>
            <p className="text-sm font-semibold text-foreground">1. Download</p>
            <p className="mt-2 text-sm text-muted-foreground">Grab the Gallop Linux binary for your host architecture.</p>
            <Button asChild className="mt-4 w-full">
              <Link href="/dashboard/download">
                <Download className="h-4 w-4" />
                Download Agent
              </Link>
            </Button>
          </div>

          <div className="rounded-2xl border border-zinc-300/90 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
              <Terminal className="h-5 w-5 text-primary" />
            </div>
            <p className="text-sm font-semibold text-foreground">2. Install</p>
            <p className="mt-2 text-sm text-muted-foreground">Run the installer and register the node with your workspace.</p>
            <div className="mt-4 rounded-lg border border-zinc-300 bg-zinc-50 p-3 dark:border-white/10 dark:bg-black/40">
              <code className="font-mono text-xs text-zinc-900 dark:text-primary">{INSTALL_CMD}</code>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-300/90 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-white/5 dark:shadow-none">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15">
                {connected ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-300" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                )}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/15 px-2 py-1 text-[11px] text-primary">
                <Brain className="h-3 w-3" />
                Jina AI
              </span>
            </div>
            <p className="text-sm font-semibold text-foreground">3. Connect</p>

            <motion.div
              className="mt-3"
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
            >
              {connected ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/50 bg-emerald-500/25 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-100">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-80 animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  System Linked: prod-web-01
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Searching for Agent...
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function HeroScrollSection() {
  return (
    <>
      <section className="relative overflow-hidden px-4 pt-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <ContainerScroll
          titleComponent={
            <>
              <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-70 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                Linux Security Platform
              </div>
              <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground md:text-6xl lg:text-7xl">
                Gallop Through the Noise.
              </h1>
              <p className="mx-auto mt-5 max-w-3xl text-lg text-muted-foreground md:text-xl">
                Our lightweight agents don't just sit there—they gallop through your infrastructure, indexing telemetry in Elasticsearch and using Jina AI to outrun threats in real-time.
              </p>
              <p className="mx-auto mt-2 max-w-3xl text-sm font-semibold text-primary md:text-base">
                Security that moves at the speed of your code.
              </p>
            </>
          }
        >
          <DashboardPreview />
        </ContainerScroll>
      </section>

      <AgentSetupStepper />
    </>
  )
}
