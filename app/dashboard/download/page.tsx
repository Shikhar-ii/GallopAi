"use client"

import { useState } from "react"
import {
  Download,
  Terminal,
  Copy,
  Check,
  Server,
  Shield,
  Loader2,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const INSTALL_SCRIPT = `curl -sSL https://get.gallop.security/install.sh | sudo bash`

const DEB_URL = "#"
const RPM_URL = "#"

function QuickStartStepper() {
  const [verified, setVerified] = useState(false)

  function runVerification() {
    setVerified(false)
    window.setTimeout(() => setVerified(true), 1800)
  }

  return (
    <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
      <CardHeader>
        <CardTitle className="text-base">Quick Start</CardTitle>
        <CardDescription>
          Connect a Linux agent in three steps.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <div className="flex min-w-[760px] items-start gap-4">
          <div className="flex w-full items-start gap-3 rounded-lg border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-background/30">
            <div className="rounded-md bg-primary/10 p-2">
              <Download className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">1. Download Binary</p>
              <p className="text-xs text-muted-foreground">Get the package for your distro.</p>
            </div>
          </div>

          <div className="mt-5 h-px w-8 shrink-0 bg-border" />

          <div className="flex w-full items-start gap-3 rounded-lg border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-background/30">
            <div className="rounded-md bg-primary/10 p-2">
              <Terminal className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">2. Run Install Script</p>
              <code className="mt-1 block truncate font-mono text-xs text-primary">
                {INSTALL_SCRIPT}
              </code>
            </div>
          </div>

          <div className="mt-5 h-px w-8 shrink-0 bg-border" />

          <div className="flex w-full items-start gap-3 rounded-lg border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-background/30">
            <div className="rounded-md bg-primary/10 p-2">
              {verified ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <Loader2 className="h-4 w-4 animate-spin text-warning" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">3. Verify Connection</p>
              <p className="text-xs text-muted-foreground">
                {verified ? "Agent connected to Elasticsearch stream." : "Checking Jina/Elasticsearch pipeline..."}
              </p>
              <Button size="sm" variant="outline" className="mt-2" onClick={runVerification}>
                Re-check
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DownloadPage() {
  const [copied, setCopied] = useState(false)

  function copyScript() {
    navigator.clipboard.writeText(INSTALL_SCRIPT)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Install Gallop Agent
        </h1>
        <p className="text-sm text-muted-foreground">
          Deploy a lightweight security agent to your Linux systems.
        </p>
      </div>

      <QuickStartStepper />

      {/* Quick install */}
      <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Terminal className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Quick Install (Recommended)</CardTitle>
              <CardDescription>
                Run this one-liner on any Linux machine to install and register
                the agent.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-4">
            <code className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-sm text-primary">
              {INSTALL_SCRIPT}
            </code>
            <Button
              variant="ghost"
              size="icon"
              onClick={copyScript}
              className="shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span className="sr-only">Copy install command</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Package downloads */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Debian / Ubuntu</CardTitle>
            <CardDescription>
              For Debian, Ubuntu, Linux Mint, and other .deb-based
              distributions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full gap-2">
              <a href={DEB_URL} download>
                <Download className="h-4 w-4" />
                Download .deb Package
              </a>
            </Button>
            <div className="mt-4 rounded-lg bg-background p-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Install manually:
              </p>
              <code className="font-mono text-xs text-foreground">
                sudo dpkg -i gallop-agent_1.4.2_amd64.deb
              </code>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
          <CardHeader>
            <CardTitle className="text-base">RHEL / Fedora</CardTitle>
            <CardDescription>
              For Red Hat, Fedora, CentOS, Rocky Linux, and other .rpm-based
              distributions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full gap-2">
              <a href={RPM_URL} download>
                <Download className="h-4 w-4" />
                Download .rpm Package
              </a>
            </Button>
            <div className="mt-4 rounded-lg bg-background p-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Install manually:
              </p>
              <code className="font-mono text-xs text-foreground">
                sudo rpm -i gallop-agent-1.4.2.x86_64.rpm
              </code>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Post-install verification */}
      <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            Post-Installation Verification
          </CardTitle>
          <CardDescription>
            After installing, verify the agent is running and connected.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="rounded-lg bg-background p-4">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              1. Check agent service status:
            </p>
            <code className="font-mono text-sm text-foreground">
              sudo systemctl status gallop-agent
            </code>
          </div>
          <div className="rounded-lg bg-background p-4">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              2. Verify connection to dashboard:
            </p>
            <code className="font-mono text-sm text-foreground">
              gallop-cli status
            </code>
          </div>
          <div className="rounded-lg bg-background p-4">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              3. Run an initial scan:
            </p>
            <code className="font-mono text-sm text-foreground">
              sudo gallop-cli scan --full
            </code>
          </div>
        </CardContent>
      </Card>

      {/* System requirements */}
      <Card className="border border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
        <CardHeader>
          <CardTitle className="text-base">System Requirements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start gap-3">
              <Server className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Hardware</p>
                <ul className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
                  <li>1 CPU core (2+ recommended)</li>
                  <li>512 MB RAM minimum</li>
                  <li>100 MB disk space</li>
                </ul>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Permissions
                </p>
                <ul className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
                  <li>Root / sudo access for installation</li>
                  <li>Outbound HTTPS (port 443) to api.gallop.security</li>
                  <li>Linux kernel 4.15 or later</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
